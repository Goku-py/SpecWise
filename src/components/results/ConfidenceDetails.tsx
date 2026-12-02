"use client"

import type { RankedItemDTO } from "@/lib/recommend/v3/types"
import { formatPercent, tierLabel } from "@/lib/results-presentation"

/** Collapsible confidence detail: tier, completeness, factors, freshness. */
export function ConfidenceDetails({ item }: { item: RankedItemDTO }) {
  const factors = Array.isArray(item.confidenceFactors)
    ? item.confidenceFactors.slice(0, 4)
    : []
  const freshness = item.priceMissing
    ? "No price data was available for this laptop."
    : item.priceStale
      ? "Price data may be outdated."
      : "Price data is current."
  return (
    <details className="border border-border bg-card">
      <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span>Confidence: {tierLabel(item.confidence)}</span>
        <span className="font-mono text-[10px] text-muted">{formatPercent(item.dataCompleteness)} complete</span>
      </summary>
      <div className="space-y-1.5 border-t border-border px-4 py-3">
        {factors.length > 0 && (
          <ul className="space-y-1">
            {factors.map((f, i) => (
              <li key={i} className="text-xs leading-relaxed text-muted">
                · {f}
              </li>
            ))}
          </ul>
        )}
        <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-text-tertiary">
          {freshness}
        </p>
      </div>
    </details>
  )
}
