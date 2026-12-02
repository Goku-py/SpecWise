"use client"

import type { RelaxEntry } from "@/lib/recommend/v3/types"
import { relaxSummary } from "@/lib/results-presentation"

interface MatchingLedgerProps {
  relaxed: boolean
  ledger: RelaxEntry[]
}

/**
 * Relaxation ledger, verbatim (no rewording of engine text).
 * Renders NOTHING unless relaxed && ledger non-empty.
 */
export function MatchingLedger({ relaxed, ledger }: MatchingLedgerProps) {
  const rows = relaxSummary(ledger)
  if (!relaxed || rows.length === 0) return null
  return (
    <div role="status" className="border border-border bg-card">
      <div className="border-b border-border px-4 py-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent-warning">
          Constraints adjusted
        </p>
        <p className="mt-1 text-sm text-foreground">
          Some constraints were adjusted to find matches.
        </p>
      </div>
      <ul className="divide-y divide-border px-4">
        {rows.map((e, i) => (
          <li key={i} className="py-2.5 font-mono text-xs leading-relaxed text-muted">
            <span className="text-foreground">{e.requirement}</span>: {e.from} → {e.to} — {e.reason}
          </li>
        ))}
      </ul>
    </div>
  )
}
