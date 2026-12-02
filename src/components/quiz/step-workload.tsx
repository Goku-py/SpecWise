/** Q1 — workloads (multi-select) and the gaming subtype. */
"use client";

import { Check } from "lucide-react";
import { useV3QuizStore } from "@/store/useV3QuizStore";
import { cn } from "@/lib/utils";
import { Chip } from "@/components/quiz/quiz-controls";
import { IMPORTANCE, WORKLOAD_CARDS } from "@/components/quiz/quiz-constants";

export function StepWorkload() {
  const store = useV3QuizStore();
  const { profile } = store;
  const gamingSel = profile.workloads.find((w) => w.id === "gaming");

  return (
    <div>
      <h2 className="mb-2 text-title text-foreground">What will you mainly use this laptop for?</h2>
      <p className="mb-2 text-sm leading-relaxed text-muted">Select all that apply. If more than one, mark each as Primary, Secondary, or Occasional.</p>
      <p className="mb-6 text-xs leading-relaxed text-muted">
        Each workload shifts the weights we score every laptop against, so a gaming pick and a study pick rank different hardware.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {WORKLOAD_CARDS.map((card) => {
          const Icon = card.icon;
          const sel = profile.workloads.find((w) => w.id === card.id);
          const active = !!sel;
          return (
            <div key={card.id} className={cn("border p-4 transition-colors sm:p-5", active ? "border-accent bg-secondary" : "border-border bg-card hover:border-border-strong")}>
              <button type="button" onClick={() => store.toggleWorkload(card.id)} aria-pressed={active} className="group block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
                <div className="mb-3 flex items-center gap-3">
                  <span className={cn("flex size-9 shrink-0 items-center justify-center border", active ? "border-accent bg-accent text-[var(--on-signal)]" : "border-border bg-paper text-muted")}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold text-foreground">{card.label}</span>
                  {active && <Check className="ml-auto h-4 w-4 text-accent" />}
                </div>
                <p className="text-xs leading-relaxed text-muted">{card.description}</p>
              </button>
              {active && profile.workloads.length > 1 && (
                <div className="mt-3 flex gap-px border border-border bg-border" role="group" aria-label={`${card.label} importance`}>
                  {IMPORTANCE.map((imp) => (
                    <button
                      key={imp}
                      type="button"
                      onClick={() => store.setImportance(card.id, imp)}
                      aria-pressed={sel.importance === imp}
                      className={cn(
                        "min-h-9 flex-1 px-2 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:z-10",
                        sel.importance === imp ? "bg-accent text-[var(--on-signal)]" : "bg-card text-muted hover:text-foreground",
                      )}
                    >
                      {imp === "primary" ? "Primary" : imp === "secondary" ? "Secondary" : "Occasional"}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {profile.workloads.length > 1 && (
        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">Primary counts most · occasional least</p>
      )}
      {gamingSel && (
        <fieldset className="mt-8 border-t border-border pt-6">
          <legend className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Which describes your gaming?</legend>
          <div className="mt-4 flex flex-wrap gap-2">
            {([["esports", "Competitive & fast (high refresh)"], ["aaa", "Story & visuals (AAA)"], ["both", "A bit of both"]] as const).map(([v, label]) => (
              <Chip key={v} active={gamingSel.subprofile === v} onClick={() => store.setGamingSubtype(v)}>{label}</Chip>
            ))}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">Different games lean on different strengths.</p>
        </fieldset>
      )}
    </div>
  );
}
