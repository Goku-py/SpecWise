import { forwardRef, type ButtonHTMLAttributes } from "react"
import { cn } from "@/lib/utils"

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger"
  size?: "sm" | "md" | "lg"
}

/**
 * Shared pill buttons. Primary is signal-filled; the secondary/outline/ghost
 * family uses neutral surfaces. Dark and light both resolve
 * through tokens, so contrast stays intentional.
 */
const buttonBase =
  "inline-flex shrink-0 items-center justify-center gap-3 whitespace-nowrap rounded-sm border font-medium tracking-[0.01em] transition-[color,background-color,border-color,transform] duration-150 active:translate-y-px " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background " +
  "disabled:pointer-events-none disabled:opacity-45"

const variants = {
  primary:
    "border-accent bg-accent text-[var(--on-signal)] hover:border-accent-hover hover:bg-accent-hover",
  secondary:
    "border-border bg-secondary text-foreground hover:border-border-strong hover:bg-card-hover",
  outline:
    "border-border-strong bg-transparent text-foreground hover:border-accent hover:bg-card-hover hover:text-accent",
  ghost:
    "border-transparent bg-transparent text-accent hover:bg-secondary",
  danger:
    "border-accent-danger bg-accent-danger text-[var(--on-danger)] hover:opacity-90",
}

const sizes = {
  sm: "min-h-11 px-4 text-sm",
  md: "min-h-12 px-5 text-base",
  lg: "min-h-14 px-7 text-base",
}

/**
 * Shared class builder so <Link>/<a> elements can be styled exactly like a
 * Button without nesting an interactive element inside another.
 */
export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonProps["variant"]
  size?: ButtonProps["size"]
  className?: string
} = {}) {
  return cn(buttonBase, variants[variant], sizes[size], className)
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled}
        className={buttonVariants({ variant, size, className })}
        {...props}
      >
        {children}
      </button>
    )
  }
)

Button.displayName = "Button"
