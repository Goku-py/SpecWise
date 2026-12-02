"use client"

import type { RankedItemDTO } from "@/lib/recommend/v3/types"
import { dimLabel } from "@/lib/results-presentation"

/**
 * Top-3 strengths as ruled evidence rows: mono dimension tag + verbatim
 * engine evidence. No adjectives beyond the data.
 */
export function WhyThisOne({ item }: { item: RankedItemDTO }) {
  if (item.strengths.length === 0) return null
  return (
    <section aria-label="Why this matches">
      <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
        Why this matches
      </h3>
      <ul className="mt-3 border-t border-border">
        {item.strengths.slice(0, 3).map((s, i) => (
          <li key={i} className="grid gap-1 border-b border-border py-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-accent">
              {dimLabel(s.dim)}
            </span>
            <span className="text-sm leading-relaxed text-foreground">{s.evidence}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
