import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"

/** Final CTA — the manual's closing instruction. Quiz first, browse second. */
export function FinalCta() {
  return (
    <section aria-labelledby="final-cta-title" className="grid-paper">
      <div className="mx-auto max-w-[88rem] px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="eyebrow mb-5">Get matched</p>
            <h2 id="final-cta-title" className="max-w-4xl text-display text-foreground">
              Stop comparing spec sheets. Start with your work.
            </h2>
            <p className="lede mt-6 max-w-xl">
              Answer a few questions. Get a ranked short list with the reasoning,
              the trade-offs and the confidence attached.
            </p>
          </div>
          <div className="lg:col-span-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4 lg:justify-end">
              <Link href="/quiz" className={buttonVariants({ size: "lg" })}>
                Start the match
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/laptops"
                className="link-rule link-rule-hover inline-flex min-h-11 items-center text-sm font-medium text-foreground"
              >
                Browse the catalog
              </Link>
            </div>
            <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-muted lg:text-right">
              Free · no account · no paid placement
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
