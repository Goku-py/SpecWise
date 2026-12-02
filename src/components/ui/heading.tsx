import type { HTMLAttributes } from "react"
import { cn } from "@/lib/utils"

type H2Props = HTMLAttributes<HTMLHeadingElement>

/** Section H2 helper for pages that render custom headers. */
export function H2({ className, ...props }: H2Props) {
  return (
    <h2
      className={cn("text-title font-normal tracking-tight text-foreground sm:text-heading", className)}
      {...props}
    />
  )
}
