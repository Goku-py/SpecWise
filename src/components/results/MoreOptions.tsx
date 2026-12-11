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
    <section aria-labelledby="more-options-heading">
      <div className="mb-8 flex items-baseline justify-between gap-3">
        <h2
          id="more-options-heading"
          className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
        >
          Also worth a look
        </h2>
        <span className="text-sm text-muted">
          {items.length - 1} more
        </span>
      </div>
      <div className="grid gap-10 md:grid-cols-2">
        {items.slice(1, 3).map((item, idx) => (
          <OptionCard key={item.laptopId} item={item} rank={idx + 2} budget={budget} />
        ))}
      </div>
      {items.length > 3 && <details className="mt-6 rounded-[8px] border border-border bg-card p-6"><summary className="cursor-pointer text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Explore {items.length - 3} more matches</summary><div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">{items.slice(3).map((item, idx) => <OptionCard key={item.laptopId} item={item} rank={idx + 4} budget={budget} />)}</div></details>}
    </section>
  )
}
