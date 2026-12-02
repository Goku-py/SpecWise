"use client"

import type { RankedItemDTO } from "@/lib/recommend/v3/types"
import { dimLabel } from "@/lib/results-presentation"

/**
 * Compromises as ruled dim rows plus the concrete missed-preference lines
 * ("You wanted X. This laptop has Y."). Renders nothing when both are empty.
 */
export function Tradeoffs({ item }: { item: RankedItemDTO }) {
  const compromises = Array.isArray(item.compromises) ? item.compromises : []
  const missed = Array.isArray(item.missedPreferred) ? item.missedPreferred : []
  if (compromises.length === 0 && missed.length === 0) return null
  return (
    <section aria-label="Trade-offs">
      <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
        Trade-offs
      </h3>
      <div className="mt-3 border-t border-border">
        {compromises.map((c, i) => (
          <div
            key={`c${i}`}
            className="flex items-baseline gap-3 border-b border-border py-2.5"
          >
            <span className="font-mono text-[10px] text-accent-warning">~</span>
            <span className="text-sm text-foreground">{dimLabel(c)}</span>
          </div>
        ))}
        {missed.map((m, i) => (
          <p key={`m${i}`} className="border-b border-border py-2.5 text-sm leading-relaxed text-muted">
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-text-tertiary">
              Preferred ·{" "}
            </span>
            You wanted {m.required}. This laptop has {m.actual}.
          </p>
        ))}
      </div>
    </section>
  )
}
