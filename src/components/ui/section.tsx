import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface SectionProps {
  id?: string
  eyebrow?: string
  title?: string
  lede?: string
  children: ReactNode
  className?: string
}

/**
 * Section shell: a hairline top rule, a mono overline and a heading, then the content grid.
 * and a serif heading, then the content grid. Callers can pass className to
 * remove the rule where the section is already bounded.
 */
export function Section({ id, eyebrow, title, lede, children, className }: SectionProps) {
  const titleId = id ? `${id}-title` : undefined
  return (
    <section
      id={id}
      aria-labelledby={title ? titleId : undefined}
      className={cn("border-t border-border py-16 lg:py-24", className)}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {(eyebrow || title || lede) && (
          <div className="mb-10 grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
              {title && (
                <h2 id={titleId} className="max-w-2xl text-heading text-foreground">
                  {title}
                </h2>
              )}
            </div>
            {lede && (
              <div className="lg:col-span-5">
                <p className="lede lg:ml-auto">{lede}</p>
              </div>
            )}
          </div>
        )}
        {children}
      </div>
    </section>
  )
}
