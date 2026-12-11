import { cn } from "@/lib/utils"

/**
 * SpecWise mark: a verified shortlist — two spec rules and a check. The rules
 * carry the ink colour; the check is the signal colour. One shape set, no box,
 * so it stays legible at 16px and reads as a ranking, not a letter.
 */
export function LogoMark({
  className,
  size = 24,
  title,
}: {
  className?: string
  size?: number
  /** Accessible name for standalone use. Omit when the wordmark is present. */
  title?: string
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      className={cn("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable={title ? undefined : "false"}
    >
      {title ? <title>{title}</title> : null}
      <path
        d="M5 6.5h22M5 14.5h15"
        stroke="currentColor"
        strokeWidth={2.9}
        strokeLinecap="square"
      />
      <path
        d="m13.5 21.5 4 4L27 15"
        stroke="var(--accent, #1B35D6)"
        strokeWidth={3.1}
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  )
}

/** Mark + wordmark. The mark is decorative next to visible text. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-baseline gap-2.5 whitespace-nowrap", className)}>
      <LogoMark size={19} className="translate-y-0.5 text-accent" />
      <span className="text-[1.5rem] font-semibold leading-none tracking-[-0.06em]" style={{ fontFamily: "var(--font-jost), sans-serif" }}>specwise<span className="text-accent">.</span></span>
    </span>
  )
}
