"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, CheckCheck, Globe2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useV3QuizStore, budgetRangeError } from "@/store/useV3QuizStore";
import { interpretProfile, formatBudgetRange } from "@/lib/recommend/v3/interpret";
import { readValidated, removeStored, writeValidated, StorageKey } from "@/lib/storage";
import { setClientRegion, useClientRegion } from "@/lib/region-store";
import { CanonicalProfileSchema } from "@/lib/recommend/v3/validate";
import { getRegion } from "@/lib/regions";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";
import { AnswerCard, SummaryRow } from "@/components/quiz/guided-controls";
import { answerFor, applyChoice, budgetPresets, cleanAnswerMemory, QUESTION_IDS, QUESTIONS, QUIZ_DRAFT_KEY, questionPath, saveCompletedQuiz, syncExternalQuizRegion, validateQuizDraft, type AnswerMemory, type QuestionId } from "@/lib/quiz-flow";
import type { CanonicalProfile, Requirement } from "@/lib/recommend/v3/types";

function questionFromUrl(): QuestionId | null {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("question");
  if (QUESTION_IDS.includes(id as QuestionId)) return id as QuestionId;
  return ({ "0": "purpose", "1": "budget", "2": "priorities", "3": "os", "4": "expert" } as Record<string, QuestionId>)[params.get("step") ?? ""] ?? null;
}
function writeQuestion(id: QuestionId, replace = false) {
  const url = new URL(window.location.href);
  url.searchParams.delete("step");
  url.searchParams.set("question", id);
  // A share payload is an entry snapshot. The draft owns subsequent edits.
  url.searchParams.delete("s");
  window.history[replace ? "replaceState" : "pushState"]({ ...window.history.state, quizQuestion: id }, "", url);
}

export function QuizShell({ region, sharedProfile }: { region: string; sharedProfile?: CanonicalProfile | null }) {
  const router = useRouter();
  const profile = useV3QuizStore((s) => s.profile);
  const reduced = useReducedMotion();
  const siteRegion = useClientRegion(getRegion(region));
  const previousSiteRegion = useRef<string | null>(null);
  const ownRegionChange = useRef(false);
  const requestAbort = useRef<AbortController | null>(null);
  const [current, setCurrent] = useState<QuestionId>("region");
  const [answers, setAnswers] = useState<AnswerMemory>({});
  const [ready, setReady] = useState(false);
  const [resumed, setResumed] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [direction, setDirection] = useState(1);
  const [customBudget, setCustomBudget] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hydrated = useRef(false);
  const path = questionPath(profile, answers);
  const index = Math.max(0, path.indexOf(current));
  const question = QUESTIONS[current];
  const selected = answerFor(profile, current, answers);
  const numberQuestion = ["ram", "storage", "vram", "weight"].includes(current);
  const required = profile.requirements.some((r) => r.id === current && r.kind === "hard");
  const budgetError = budgetRangeError(profile.budget.min, profile.budget.max, profile.budget.noMax);

  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    const draft = sharedProfile ? null : readValidated(QUIZ_DRAFT_KEY, validateQuizDraft);
    const saved = sharedProfile ?? draft?.profile ?? readValidated(StorageKey.V3Profile, (u) => {
      const parsed = CanonicalProfileSchema.safeParse(u);
      return parsed.success ? parsed.data : null;
    });
    if (saved) useV3QuizStore.setState({ profile: saved });
    else {
      useV3QuizStore.getState().reset();
      useV3QuizStore.getState().setRegion(region);
    }
    const p = useV3QuizStore.getState().profile;
    const memory: AnswerMemory = draft?.answers ?? (p.requirements.some((r) => r.provenance.source === "advanced") ? { expert: "yes" } : {});
    const sequence = questionPath(p, memory);
    const wanted = questionFromUrl() ?? draft?.current ?? "region";
    const id = sequence.includes(wanted) && (p.workloads.length > 0 || wanted === "region" || wanted === "purpose") ? wanted : "region";
    setAnswers(memory);
    setCurrent(id);
    setCustomBudget(p.budget.max != null && !budgetPresets(p.region).includes(p.budget.max));
    setResumed(!!draft);
    writeQuestion(id, true);
    setReady(true);
  }, [region, sharedProfile]);

  useEffect(() => {
    if (ready && !budgetError) writeValidated(QUIZ_DRAFT_KEY, { version: 1, profile, answers, current });
  }, [ready, profile, answers, current, budgetError]);
  useEffect(() => () => requestAbort.current?.abort(), []);

  useEffect(() => {
    if (!ready) return;
    const changed = ownRegionChange.current ? null : syncExternalQuizRegion(profile, previousSiteRegion.current, siteRegion.code);
    previousSiteRegion.current = siteRegion.code;
    if (!changed) return;
    requestAbort.current?.abort();
    requestAbort.current = null;
    useV3QuizStore.setState({ profile: changed });
    setAnswers((saved) => { const next = { ...saved }; delete next.budget; return next; });
    setCustomBudget(false);
    setSubmitting(false);
    setNotice("Your shopping region changed from the site menu. Please confirm your budget in the new local currency.");
    setError(null);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- synchronize an external cookie-region change and require explicit budget reconfirmation
    if (current !== "region") { setCurrent("budget"); writeQuestion("budget"); }
  }, [ready, profile, siteRegion.code, current]);

  useEffect(() => {
    function onPop() {
      const target = questionFromUrl() ?? "region";
      setCurrent(questionPath(useV3QuizStore.getState().profile, answers).includes(target) ? target : "purpose");
      setDirection(-1);
      setError(null);
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [answers]);

  useEffect(() => {
    if (ready) headingRef.current?.focus({ preventScroll: true });
  }, [ready, current]);

  function navigate(id: QuestionId) {
    setDirection(path.indexOf(id) > index ? 1 : -1);
    setCurrent(id);
    setError(null);
    writeQuestion(id);
  }
  function choose(value: string) {
    let next = value;
    if (question.multiple) {
      const values = selected ? selected.split(",") : [];
      if (!values.includes(value) && question.limit && values.length >= question.limit) {
        setError(`Choose up to ${question.limit}. Remove one to change your choices.`);
        return;
      }
      next = values.includes(value) ? values.filter((v) => v !== value).join(",") : [...values, value].join(",");
    }
    const changedRegion = current === "region" && profile.region !== value;
    const updated = applyChoice(profile, current, next, required);
    let memory: AnswerMemory = { ...answers, [current]: next };
    if (changedRegion) {
      delete memory.budget;
      setNotice("Your shopping region changed. Please confirm a new budget in the local currency.");
    }
    if (current === "purpose" || current === "secondary" || current === "priorities") {
      const valid = cleanAnswerMemory(updated, memory);
      if (Object.keys(valid).length < Object.keys(memory).length || updated.requirements.length < profile.requirements.length) setNotice("Your activities or priorities changed, so details that no longer apply have been removed.");
      memory = valid;
    }
    if (current === "expert" && value === "no" && profile.requirements.some((r) => r.provenance.source === "advanced")) setNotice("Your saved exact specifications are kept and shown in the review. Choose ‘I know my specifications’ to edit or remove them.");
    useV3QuizStore.setState({ profile: updated });
    setAnswers(memory);
    setError(null);
  }
  function continueQuiz() {
    if (current === "purpose" && profile.workloads.length === 0) return setError("Choose your main activity to continue.");
    if (current === "budget" && (budgetError || (profile.budget.max == null && !profile.budget.noMax))) return setError(budgetError ?? "Choose a budget, enter an amount, or select I'm still deciding.");
    if (current === "expert" && !selected) return setError("Choose whether you'd like to add exact specifications.");
    if (current === "region") {
      ownRegionChange.current = true;
      const previous = siteRegion.code;
      void setClientRegion(profile.region).then((ok) => {
        previousSiteRegion.current = ok ? profile.region : previous;
        ownRegionChange.current = false;
        if (ok) router.refresh();
        else setNotice("Your quiz region is saved here. The site-wide region could not be updated; try the region picker later.");
      });
    }
    const memory = { ...answers, [current]: current === "budget" ? (profile.budget.noMax ? "flexible" : String(profile.budget.max)) : selected };
    setAnswers(memory);
    navigate(questionPath(profile, memory)[index + 1] ?? "review");
  }
  function startFresh() {
    useV3QuizStore.getState().reset();
    removeStored(QUIZ_DRAFT_KEY);
    setAnswers({});
    setResumed(false);
    setNotice("");
    setCustomBudget(false);
    navigate("region");
  }
  function removeExactSpecification(id: Requirement["id"]) {
    useV3QuizStore.setState({ profile: { ...profile, requirements: profile.requirements.filter((r) => r.id !== id) } });
    setNotice("The exact specification was removed. Your workload still guides matching.");
  }
  async function submit() {
    if (profile.budget.max == null && !profile.budget.noMax) {
      navigate("budget");
      setError("Please confirm your budget in the current shopping currency.");
      return;
    }
    const parsed = CanonicalProfileSchema.safeParse(profile);
    if (!parsed.success) {
      setError("Please check your main activity and budget before continuing.");
      return;
    }
    setSubmitting(true);
    setError(null);
    const controller = new AbortController();
    requestAbort.current = controller;
    try {
      const response = await fetch("/api/quiz", { method: "POST", signal: controller.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ schemaVersion: "v3", profile }) });
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) throw new Error(response.status === 429 ? "A few too many requests. Wait a minute, then try again." : data.error ?? "We couldn't build your shortlist. Please try again.");
      if (!saveCompletedQuiz(profile, data)) throw new Error("Your browser could not save the shortlist. Allow local storage for SpecWise or free up browser storage, then try again. Keep this page open to retain your current answers.");
      removeStored(QUIZ_DRAFT_KEY);
      useV3QuizStore.getState().setSubmitted(true);
      router.push("/results");
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(e instanceof Error ? e.message : "Connection interrupted. Your answers are saved; please try again.");
      setSubmitting(false);
    } finally {
      if (requestAbort.current === controller) requestAbort.current = null;
    }
  }
  const interpretation = useMemo(() => current === "review" && profile.workloads.length > 0 ? interpretProfile(profile) : null, [current, profile]);
  const phase = current === "review" ? 2 : path.indexOf(current) > path.indexOf("expert") ? 1 : 0;
  if (!ready) return <div className="mx-auto max-w-3xl px-6 py-24" role="status"><p className="text-muted">Getting your questions ready…</p></div>;

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"><ArrowLeft className="size-4" /> Back to SpecWise</Link>
        <span className="inline-flex items-center gap-2 text-sm text-muted"><Globe2 className="size-4" />{getRegion(profile.region).label} · {profile.currency}</span>
      </div>
      <div className="grid gap-8 border-t border-border pt-7 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14 lg:pt-10">
        <aside>
          <p className="editorial-label">02 / Your field notes</p>
          <h1 className="mt-5 text-4xl font-medium leading-[1.05] tracking-tight text-foreground">A few answers.<br /><span className="font-display font-normal italic">A clearer choice.</span></h1>
          <p className="mt-4 text-base leading-relaxed text-muted">Tell us about your day. We&apos;ll help you find the hardware that fits it.</p>
          <ol aria-label="Quiz phases" className="mt-7 flex flex-wrap gap-x-5 gap-y-2 lg:flex-col lg:gap-0">
            {["Your everyday needs", "Optional details", "Your shortlist"].map((label, i) => <li key={label} aria-current={phase === i ? "step" : undefined} className={cn("flex min-h-11 items-center gap-3 text-sm lg:border-b lg:border-border", phase === i ? "font-semibold text-foreground" : "text-muted")}><span className={cn("flex size-6 shrink-0 items-center justify-center font-mono text-xs", phase === i ? "text-accent" : "text-muted")}>{phase > i ? <Check className="size-3.5" /> : `0${i + 1}`}</span><span>{label}</span></li>)}
          </ol>
          <p className="mt-6 hidden text-sm leading-relaxed text-muted lg:block">No account needed.<br />No paid placement.</p>
        </aside>
        <section aria-label="Guided laptop quiz" aria-busy={submitting} className="min-w-0 border-t border-border pt-6 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
          <div className="mb-6 flex items-center justify-between gap-4 border-b border-border pb-5">
            <p className="editorial-label">{current === "review" ? "Ready when you are" : `Question ${String(index + 1).padStart(2, "0")} / ${phase === 1 ? "optional details" : "tailored to you"}`}</p>
            <button type="button" onClick={startFresh} disabled={submitting} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm text-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"><RotateCcw className="size-3.5" /> Start fresh</button>
          </div>
          {resumed && <div role="status" className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground"><span>Your unfinished quiz is ready to continue.</span><button type="button" onClick={() => setResumed(false)} className="min-h-9 font-medium underline underline-offset-4">Dismiss</button></div>}
          {notice && <p role="status" className="mb-5 border-l-2 border-accent bg-card px-4 py-3 text-sm leading-relaxed text-foreground">{notice}</p>}
          <fieldset disabled={submitting} className="min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={current} initial={{ opacity: 0, x: reduced ? 0 : direction * 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduced ? 0 : direction * -14 }} transition={{ duration: reduced ? 0 : 0.23 }} onAnimationComplete={() => headingRef.current?.focus({ preventScroll: true })}>
              <h2 ref={headingRef} tabIndex={-1} className="text-3xl font-medium leading-[1.1] tracking-tight text-foreground outline-none sm:text-[2.75rem]">{question.title}</h2>
              <p id="question-help" className="mt-3 max-w-xl text-base leading-relaxed text-muted">{question.help}</p>
              <div className="mt-7 min-h-64">
                {current === "review" && interpretation ? (
                  <div className="space-y-3">
                    <SummaryRow title="Shopping in" text={getRegion(profile.region).label} onEdit={() => navigate("region")} />
                    <SummaryRow title="Main activity & other uses" text={interpretation.workloads.map((w) => `${w.label}${w.subprofileLabel ? ` · ${w.subprofileLabel}` : ""}`).join("; ")} onEdit={() => navigate("purpose")} />
                    <SummaryRow title="Your budget" text={formatBudgetRange(profile.budget.min, profile.budget.max, profile.budget.noMax, profile.currency) ?? "Still deciding"} onEdit={() => navigate("budget")} />
                    <SummaryRow title="What matters to you" text={profile.priorities.length ? profile.priorities.map((v) => QUESTIONS.priorities.options?.find((o) => o.value === v)?.label).join(" · ") : "A balanced recommendation"} onEdit={() => navigate("priorities")} />
                    <SummaryRow title="Operating system" text={QUESTIONS.os.options?.find((o) => o.value === answerFor(profile, "os", answers))?.label ?? "Open to options"} onEdit={() => navigate("os")} />
                    {(interpretation.mustHaves.length > 0 || interpretation.preferences.length > 0) && <div className="rounded-lg border border-border p-4"><p className="mb-2 text-sm font-semibold text-foreground">Your requirements & preferences</p><ul className="space-y-2 text-sm leading-relaxed text-muted">{interpretation.mustHaves.map((m) => <li key={`must-${m.id}`}>{m.text} <span className="text-foreground">· Required</span>{profile.requirements.some((r) => r.id === m.id && r.provenance.source === "advanced") && <button type="button" onClick={() => removeExactSpecification(m.id)} aria-label={`Remove ${m.text}`} className="ml-2 inline-flex min-h-11 items-center px-2 text-sm font-medium text-accent underline underline-offset-4">Remove</button>}</li>)}{interpretation.preferences.map((p) => <li key={`pref-${p.id}`}>{p.text} · {p.honestNote}{profile.requirements.some((r) => r.id === p.id && r.provenance.source === "advanced") && <button type="button" onClick={() => removeExactSpecification(p.id)} aria-label={`Remove ${p.text}`} className="ml-2 inline-flex min-h-11 items-center px-2 text-sm font-medium text-accent underline underline-offset-4">Remove</button>}</li>)}</ul><button type="button" onClick={() => { setAnswers({ ...answers, expert: "yes" }); navigate("expert"); }} className="mt-3 min-h-10 text-sm font-medium text-accent underline underline-offset-4">Edit exact specifications</button></div>}
                    {interpretation.contradictions.length > 0 && <div role="status" className="rounded-lg border border-accent-warning/40 bg-secondary p-4 text-sm leading-relaxed text-foreground">{interpretation.contradictions.map((c) => <p key={c}>{c}</p>)}<p className="mt-2">You can change an answer above before finding matches.</p></div>}
                    <p className="pt-2 text-sm leading-relaxed text-muted">We may suggest small adjustments if the catalog is limited. Your operating system, new-only choice and minimum budget stay fixed. Results explain any adjustments.</p>
                  </div>
                ) : current === "budget" ? (
                  <div className="space-y-5">
                    <div className="grid grid-cols-2 gap-3">{budgetPresets(profile.region).map((amount) => <AnswerCard key={amount} active={!customBudget && !profile.budget.noMax && profile.budget.max === amount} label={new Intl.NumberFormat("en", { style: "currency", currency: profile.currency, maximumFractionDigits: 0 }).format(amount)} hint="Comfortable maximum" onClick={() => { useV3QuizStore.getState().setBudget(null, amount, false); setCustomBudget(false); setError(null); }} />)}</div>
                    <AnswerCard active={customBudget && !profile.budget.noMax} label="Enter my own budget" onClick={() => { setCustomBudget(true); useV3QuizStore.getState().setBudget(profile.budget.min, profile.budget.max, false); }} />
                    {customBudget && <div><label htmlFor="quiz-max-budget" className="mb-2 block text-sm font-semibold text-foreground">Maximum budget ({profile.currency})</label><input id="quiz-max-budget" type="number" min={0} max={10000000} inputMode="numeric" value={profile.budget.max ?? ""} onChange={(e) => { useV3QuizStore.getState().setBudget(profile.budget.min, e.target.value === "" ? null : Number(e.target.value), false); setError(null); }} aria-invalid={!!budgetError} aria-describedby={budgetError ? "budget-error" : "question-help"} className="h-14 w-full rounded-lg border border-border bg-background px-4 text-lg text-foreground outline-none focus:border-accent focus:ring-2 focus:ring-ring/30" />{budgetError && <p id="budget-error" role="alert" className="mt-2 text-sm text-accent-danger">{budgetError}</p>}</div>}
                    <AnswerCard active={profile.budget.noMax} label="I'm still deciding" hint="Keep the budget open for now." onClick={() => { useV3QuizStore.getState().setBudget(null, null, true); setCustomBudget(false); setError(null); }} />
                  </div>
                ) : (
                  <div role="group" aria-label={question.title} aria-describedby="question-help" className={cn("grid gap-3", ["region", "purpose", "secondary", "priorities"].includes(current) && "sm:grid-cols-2")}>
                    {question.options?.filter((o) => current !== "secondary" || o.value !== answerFor(profile, "purpose", answers)).map((o) => <AnswerCard key={o.value} active={question.multiple ? selected.split(",").includes(o.value) : selected === o.value} label={o.label} hint={o.hint} onClick={() => choose(o.value)} multiple={question.multiple} />)}
                  </div>
                )}
                {numberQuestion && selected !== "any" && <fieldset className="mt-5 rounded-lg bg-secondary p-4"><legend className="px-1 text-sm font-semibold text-foreground">How firm is this?</legend><div className="grid gap-3 sm:grid-cols-2">{[{ label: "Would be nice", value: false, hint: "Flag laptops below my preference." }, { label: "Required", value: true, hint: "Filter out laptops below this." }].map((strength) => <AnswerCard key={strength.label} active={required === strength.value} label={strength.label} hint={strength.hint} onClick={() => useV3QuizStore.setState({ profile: applyChoice(profile, current, selected, strength.value) })} />)}</div></fieldset>}
              </div>
            </motion.div>
          </AnimatePresence>
          </fieldset>
          {error && <p role="alert" className="mt-5 rounded-lg border border-accent-danger/40 px-4 py-3 text-sm text-accent-danger">{error}</p>}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
            <Button variant="ghost" onClick={() => navigate(path[Math.max(0, index - 1)])} disabled={index === 0 || submitting} className="gap-2"><ArrowLeft className="size-4" />Back</Button>
            {current === "review" ? <Button size="lg" onClick={submit} disabled={submitting} className="gap-2">{submitting ? "Finding your matches…" : "Find my matches"}<CheckCheck className="size-4" /></Button> : <Button size="lg" onClick={continueQuiz} className="gap-2">{current === "expert" && selected !== "yes" ? "Review my answers" : current === "secondary" && !selected ? "Nothing else" : current === "priorities" && !selected ? "Keep it balanced" : "Continue"}<ArrowRight className="size-4" /></Button>}
          </div>
          <p className="mt-5 text-center text-sm text-muted">{submitting ? "Matching your needs to the current catalog." : "Your answers are saved on this device as you go."}</p>
        </section>
      </div>
    </div>
  );
}
