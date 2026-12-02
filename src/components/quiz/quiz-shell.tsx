/**
 * QuizShell — layout, progress, navigation, review and submit wiring.
 * Steps live in sibling files; the store holds the canonical v3 profile and
 * this shell only edits it. Submit POSTs { schemaVersion:"v3", profile }.
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useV3QuizStore, QUICK_STEPS, budgetRangeError } from "@/store/useV3QuizStore";
import { interpretProfile } from "@/lib/recommend/v3/interpret";
import { ReviewSummary } from "@/components/quiz/ReviewSummary";
import { AdvancedPanel } from "@/components/quiz/advanced-panel";
import { StepBudget } from "@/components/quiz/step-budget";
import { StepMustHaves } from "@/components/quiz/step-must-haves";
import { StepPriorities } from "@/components/quiz/step-priorities";
import { StepWorkload } from "@/components/quiz/step-workload";
import { readValidated, removeStored, writeValidated, StorageKey } from "@/lib/storage";
import { writeBinding } from "@/lib/result-binding";
import { useClientRegion } from "@/lib/region-store";
import { CanonicalProfileSchema } from "@/lib/recommend/v3/validate";
import { getRegion } from "@/lib/regions";
import { parseStepParam, urlWithStep } from "@/lib/quiz-step";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import type { CanonicalProfile } from "@/lib/recommend/v3/types";

const LAST_STEP = QUICK_STEPS.length; // advanced refinement

/** ?step= is a shareable, in-place mirror of the step — never a navigation. */
function readUrlStep(): number | null {
  return parseStepParam(new URLSearchParams(window.location.search).get("step"), LAST_STEP);
}

function writeUrlStep(step: number): void {
  window.history.replaceState(
    window.history.state,
    "",
    urlWithStep(window.location.href, step),
  );
}

export function QuizShell({ region, sharedProfile }: { region: string; sharedProfile?: CanonicalProfile | null }) {
  const router = useRouter();
  const store = useV3QuizStore();
  const reduced = useReducedMotion();
  // Cookie-truth region; the server prop is the hydration snapshot.
  const clientRegionCode = useClientRegion(getRegion(region)).code;
  const { profile, step } = store;
  const [direction, setDirection] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Phase 3: review is a mode, not a step — progress stays frozen.
  const [reviewing, setReviewing] = useState(false);
  const [resumed, setResumed] = useState(false);
  const submitBtnRef = useRef<HTMLButtonElement>(null);
  const stepRegionRef = useRef<HTMLDivElement>(null);
  const focusStep = useRef(false);

  // Share-link hydration: applied once after mount (the store is the single
  // source of truth; a null/invalid payload opens an empty quiz).
  // Refine-answers hydration: with no share payload, restore the last
  // submitted profile (if any) so Back shows the user's answers instead of
  // defaults. Stored data is revalidated; anything invalid opens empty.
  // ?step= is restored last so a reload keeps the user on their step.
  const hydrated = useRef(false);
  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    if (sharedProfile) {
      store.loadProfile(sharedProfile);
    } else {
      const stored = readValidated(StorageKey.V3Profile, (u) => {
        const parsed = CanonicalProfileSchema.safeParse(u);
        return parsed.success ? parsed.data : null;
      });
      if (stored) {
        const before = useV3QuizStore.getState();
        const wasEmpty =
          before.profile.workloads.length === 0 && before.profile.requirements.length === 0;
        store.loadProfile(stored);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is client-only; the notice must appear after mount
        if (wasEmpty && stored.workloads.length > 0) setResumed(true);
      }
    }
    const urlStep = readUrlStep();
    // A step link is only meaningful once a workload exists; ignore deep
    // links on an empty quiz instead of opening an orphan step.
    if (urlStep != null && (urlStep <= 1 || useV3QuizStore.getState().profile.workloads.length > 0)) {
      if (urlStep === LAST_STEP) store.setAdvancedOpen(true);
      store.go(urlStep);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mirror step changes into ?step=N without a navigation. Skipped on the
  // first render so mount hydration owns the URL.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    writeUrlStep(step);
  }, [step]);

  // Keep an untouched quiz in sync with the site region (header picker, proxy
  // geo, another tab). Once a workload exists, the quiz owns the choice.
  useEffect(() => {
    const s = useV3QuizStore.getState();
    if (
      s.profile.workloads.length === 0 &&
      s.profile.requirements.length === 0 &&
      s.profile.region !== clientRegionCode
    ) {
      s.setRegion(clientRegionCode);
    }
  }, [clientRegionCode]);

  // Editing from the review screen lands focus on the step it opened.
  useEffect(() => {
    if (!focusStep.current) return;
    focusStep.current = false;
    stepRegionRef.current?.focus();
  }, [step, reviewing]);

  const QUICK_TOTAL = QUICK_STEPS.length;
  const inAdvanced = store.advancedOpen && step === QUICK_STEPS.length;
  const go = (next: number) => {
    setDirection(next > step ? 1 : -1);
    store.go(next);
  };

  const budgetErr = budgetRangeError(profile.budget.min, profile.budget.max, profile.budget.noMax);
  const canNext = step === 0 ? profile.workloads.length > 0 : step === 1 ? !budgetErr : true;

  async function submit() {
    if (budgetErr) {
      setError(budgetErr);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ schemaVersion: "v3", profile }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error((data as { error?: string }).error ?? "Recommendation failed");
      writeValidated(StorageKey.V3Results, data);
      writeValidated(StorageKey.V3Profile, profile);
      // Phase 5 binding: fingerprint the EXACT profile POSTed so results
      // can prove they came from these answers (overwrites any prior run).
      writeBinding(profile);
      store.setSubmitted(true);
      router.push("/results");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Recommendation failed");
    } finally {
      setSubmitting(false);
    }
  }

  // Review gate: validate first (same guards as submit), then enter review
  // mode instead of POSTing. Review is not a step — step + answers intact.
  function openReview() {
    if (budgetErr) {
      setError(budgetErr);
      return;
    }
    if (profile.workloads.length === 0) {
      go(0);
      return;
    }
    setError(null);
    setReviewing(true);
  }

  function closeReview() {
    setReviewing(false);
    requestAnimationFrame(() => submitBtnRef.current?.focus());
  }

  function editFromReview(next: number) {
    focusStep.current = true;
    setReviewing(false);
    if (next === QUICK_STEPS.length) store.setAdvancedOpen(true);
    go(next);
  }

  function startFresh() {
    store.reset();
    removeStored(StorageKey.V3Profile);
    removeStored(StorageKey.V3Results);
    removeStored(StorageKey.Binding);
    setResumed(false);
    setError(null);
    setReviewing(false);
    go(0);
  }

  const interpretation = useMemo(
    () => (reviewing ? interpretProfile(profile) : null),
    [reviewing, profile],
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <p className="kicker">Find your laptop</p>
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
          No account · ~2 minutes
        </p>
      </div>
      <h1 className="mb-8 text-heading text-foreground">Tell us what you run.</h1>
      <nav aria-label="Quiz progress" className="mb-8 border-y border-border py-4">
        <div className="mb-3 flex items-center justify-between gap-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-foreground">
            {inAdvanced ? "Fine-tuning - optional, skip anytime" : QUICK_STEPS[Math.min(step, QUICK_STEPS.length - 1)]}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
            {inAdvanced ? `${QUICK_TOTAL} / ${QUICK_TOTAL}` : `${Math.min(step + 1, QUICK_TOTAL)} / ${QUICK_TOTAL}`}
          </span>
        </div>
        <Progress
          value={inAdvanced ? QUICK_TOTAL : step + 1}
          max={QUICK_TOTAL}
          label="Quiz progress"
        />
      </nav>

      {reviewing && interpretation ? (
        <ReviewSummary
          interpretation={interpretation}
          onConfirm={submit}
          onBack={closeReview}
          onEdit={editFromReview}
          onEditAdvanced={() => editFromReview(QUICK_STEPS.length)}
          hasAdvanced={profile.requirements.some(r => r.provenance.source === "advanced")}
          submitting={submitting}
        />
      ) : (
        <>
      {resumed && (
        <div className="mb-4 flex flex-wrap items-center gap-x-1.5 border border-border bg-secondary px-4 py-3 text-sm text-foreground">
          <span role="status">Resumed your last answers —</span>
          <button
            type="button"
            onClick={startFresh}
            className="rounded font-medium text-foreground underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Start fresh
          </button>
          <button
            type="button"
            aria-label="Dismiss resume notice"
            onClick={() => setResumed(false)}
            className="ml-auto rounded p-0.5 text-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
      <div
        ref={stepRegionRef}
        tabIndex={-1}
        role="group"
        aria-label={QUICK_STEPS[Math.min(step, QUICK_STEPS.length - 1)]}
        className="relative overflow-hidden focus-visible:outline-none"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={{ opacity: 0, x: reduced ? 0 : direction * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: reduced ? 0 : direction * -24 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            {step === 0 && <StepWorkload />}
            {step === 1 && <StepBudget budgetError={budgetErr} />}
            {step === 2 && <StepPriorities />}
            {step === 3 && <StepMustHaves />}
            {inAdvanced && <AdvancedPanel />}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-8 flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (step === 0) {
              startFresh();
            } else if (inAdvanced) {
              go(QUICK_STEPS.length - 1);
            } else {
              go(step - 1);
            }
          }}
        >
          <ArrowLeft className="mr-1 h-4 w-4" /> {step === 0 ? "Start over" : inAdvanced ? "Back to questions" : "Back"}
        </Button>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {!inAdvanced && step < QUICK_STEPS.length - 1 && (
            <Button size="lg" disabled={!canNext} onClick={() => go(step + 1)} className="gap-2">
              <span className="font-mono text-xs">NEXT</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
          {!inAdvanced && step === QUICK_STEPS.length - 1 && (
            <>
              <Button variant="outline" size="sm" onClick={() => { store.setAdvancedOpen(true); go(QUICK_STEPS.length); }}>
                Refine further
              </Button>
              <Button ref={submitBtnRef} size="lg" disabled={submitting || !!budgetErr} onClick={openReview} className="gap-2">
                <span className="font-mono text-xs">{submitting ? "SCORING…" : "SEE MY MATCHES"}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </>
          )}
          {inAdvanced && step < QUICK_STEPS.length && (
            <Button size="lg" disabled={!canNext} onClick={() => go(step + 1)} className="gap-2">
              <span className="font-mono text-xs">NEXT</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
          {inAdvanced && step === QUICK_STEPS.length && (
            <Button ref={submitBtnRef} size="lg" disabled={submitting || !!budgetErr} onClick={openReview} className="gap-2">
              <span className="font-mono text-xs">{submitting ? "SCORING…" : "SEE MY MATCHES"}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
        </>
      )}
      {error && <p role="alert" className="mt-4 border border-accent-danger/40 bg-card px-4 py-3 text-sm text-accent-danger">{error}</p>}
    </div>
  );
}
