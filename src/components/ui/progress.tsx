import { cn } from "@/lib/utils"

interface ProgressProps {
  value: number
  max?: number
  className?: string
  label?: string
}

/** Ruled progress indicator: square track, signal fill. */
export function Progress({ value, max = 100, className, label = "Progress" }: ProgressProps) {
  const pct = Math.min(Math.max((value / max) * 100, 0), 100)
  return (
    <div
      className={cn("h-1.5 w-full overflow-hidden rounded-sm bg-secondary-soft", className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <div
        className="h-full bg-accent transition-all duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
