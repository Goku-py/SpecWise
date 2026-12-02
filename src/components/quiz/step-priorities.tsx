/** Q3 — up to two priorities; extra picks are refused with a note. */
"use client";

import { useState } from "react";
import { useV3QuizStore } from "@/store/useV3QuizStore";
import { cn } from "@/lib/utils";
import { Q3_OPTIONS } from "@/components/quiz/quiz-constants";
import type { Q3Pick } from "@/lib/recommend/v3/types";

export function StepPriorities() {
  const store = useV3QuizStore();
  const { profile } = store;
  // Shown only while the cap is actually held, so a reset clears it.
  const [capped, setCapped] = useState(false);
  const note = capped && profile.priorities.length >= 2;

  const pick = (id: Q3Pick) => {
    const active = profile.priorities.includes(id);
    if (!active && profile.priorities.length >= 2) {
      setCapped(true);
      return;
    }
    setCapped(false);
    store.togglePriority(id);
  };

  return (
    <div>
      <h2 className="mb-2 text-title text-foreground">What matters most?</h2>
      <p className="mb-2 text-sm leading-relaxed text-muted">You can skip this — your workload already gives us a sensible starting point.</p>
      <p className="mb-6 text-xs leading-relaxed text-muted">
        Your picks tilt the balance of the score. Good value switches to a value-weighted ranking; the rest shift the matching weights.
      </p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {Q3_OPTIONS.map((opt) => {
          const active = profile.priorities.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => pick(opt.id)}
              aria-pressed={active}
              className={cn("border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background", active ? "border-accent bg-secondary" : "border-border bg-card hover:border-border-strong")}
            >
              <div className="flex items-baseline gap-2">
                <span className={cn("font-mono text-[10px]", active ? "text-accent" : "text-text-tertiary")}>
                  {active ? "✓" : "+"}
                </span>
                <span className="text-sm font-semibold text-foreground">{opt.label}</span>
              </div>
              <div className="mt-1 pl-5 text-xs leading-relaxed text-muted">{opt.hint}</div>
            </button>
          );
        })}
      </div>
      {note && (
        <p aria-live="polite" className="mt-4 text-xs leading-relaxed text-muted">Pick up to two — remove one to change your picks.</p>
      )}
    </div>
  );
}
