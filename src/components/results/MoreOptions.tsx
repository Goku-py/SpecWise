"use client"

import type { RankedItemDTO } from "@/lib/recommend/v3/types"
import type { BudgetRange } from "@/lib/results-presentation"
import { OptionCard } from "./OptionCard"

/** Runners-up in engine order (never re-sorted). Renders nothing when ≤1 item. */
export function MoreOptions({
  items,
  budget,
}: {
  items: RankedItemDTO[]
  budget?: BudgetRange | null
}) {
  if (!Array.isArray(items) || items.length <= 1) return null
  return (
    <section aria-labelledby="more-options-heading" className="border border-border bg-card">
      <div className="flex items-baseline justify-between gap-3 border-b border-border px-5 py-3">
        <h2
          id="more-options-heading"
          className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted"
        >
          Runners-up
        </h2>
        <span className="font-mono text-[10px] text-text-tertiary">
          {items.length - 1} more
        </span>
      </div>
      <div className="px-5">
        {items.slice(1).map((item, idx) => (
          <OptionCard key={item.laptopId} item={item} rank={idx + 2} budget={budget} />
        ))}
      </div>
    </section>
  )
}
