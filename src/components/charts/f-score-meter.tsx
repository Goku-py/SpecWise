"use client"

import { useCountUp } from "@/hooks/use-count-up"

export interface FScoreMeterProps {
  score: number
  label?: string
  /** Retained for call-site compatibility; the score plate is fluid. */
  size?: number
  animate?: boolean
}

/**
 * Score plate: the overall score as a serif numeral over a ruled 0–100 scale.
 * Dual-encoded (number + label + bar), no colour-only meaning.
 */
export function FScoreMeter({ score, label = "Overall", animate = true }: FScoreMeterProps) {
  const clamped = Math.min(100, Math.max(0, score))
  const counted = useCountUp(animate ? clamped : 0, 700)
  const displayed = animate ? counted : clamped

  return (
    <div
      className="w-full max-w-xs border border-border bg-paper px-4 py-3"
      role="img"
      aria-label={`${label}: ${clamped} out of 100`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-serif text-4xl leading-none text-foreground">{displayed}</span>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
          / 100
        </span>
      </div>
      <div className="mt-3 h-px w-full bg-border" aria-hidden="true">
        <div className="h-px bg-accent" style={{ width: `${clamped}%` }} />
      </div>
      <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.14em] text-muted">{label}</p>
    </div>
  )
}
