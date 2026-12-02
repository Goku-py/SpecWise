"use client"

import type { RankedItemDTO } from "@/lib/recommend/v3/types"
import { dimLabel, overallGap } from "@/lib/results-presentation"

interface WhyAboveProps {
  top: RankedItemDTO
  second: RankedItemDTO | null
}

/**
 * "Why above #2" — won/lost dimensions with deltas plus the overall gap.
 * Renders only when whyAbove exists and has at least one row.
 */
export function WhyAbove({ top, second }: WhyAboveProps) {
  const why = top.whyAbove
  if (!why) return null
  const won = Array.isArray(why.won) ? why.won.slice(0, 2) : []
  const lost = Array.isArray(why.lost) ? why.lost.slice(0, 2) : []
  if (won.length === 0 && lost.length === 0) return null
  const gap = second ? overallGap(top, second) : null
  return (
    <section aria-label="Why ranked above the next option">
      <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
        Against #2
      </h3>
      <div className="mt-3 border-t border-border">
        {won.map((w, i) => (
          <div
            key={`w${i}`}
            className="flex items-baseline justify-between gap-3 border-b border-border py-2.5"
          >
            <span className="text-sm text-foreground">{dimLabel(w.dim)}</span>
            <span className="font-mono text-xs text-accent-success">
              {typeof w.delta === "number" ? `+${w.delta.toFixed(2)}` : "—"}
            </span>
          </div>
        ))}
        {lost.map((l, i) => (
          <div
            key={`l${i}`}
            className="flex items-baseline justify-between gap-3 border-b border-border py-2.5"
          >
            <span className="text-sm text-muted">{dimLabel(l.dim)}</span>
            <span className="font-mono text-xs text-muted">
              {typeof l.delta === "number" ? l.delta.toFixed(2) : "—"}
            </span>
          </div>
        ))}
        {typeof gap === "number" && (
          <p className="py-2.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
            Overall gap · +{gap.toFixed(2)}
          </p>
        )}
      </div>
    </section>
  )
}
