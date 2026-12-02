import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { WORKLOAD_PREFILL_META, buildWorkloadPrefillPath } from "./lib/prefill"
import { WORKLOAD_IDS } from "@/lib/workloads"
import { heroCatalogNote } from "./lib/catalog-note"

interface HeroProps {
  machineCount: number
  priceCount: number
  regionCount: number
  region: string
  currency: string
}

const WEIGHTS = [
  { key: "W", label: "Workload fit", value: "0.65" },
  { key: "C", label: "Requirements fit", value: "0.20" },
  { key: "V", label: "Value", value: "0.15" },
] as const

/**
 * Hero — the cover. One H1, a direct promise, the workload index
 * and a live evidence panel. No decorative product render; the panel shows the
 * actual scoring weights and live catalog counts.
 */
export function Hero({ machineCount, priceCount, regionCount, region, currency }: HeroProps) {
  return (
    <section aria-labelledby="hero-title" className="grid-paper border-b border-border">
      <div className="mx-auto max-w-[88rem] px-4 pb-12 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pb-16 lg:pt-24">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <p className="kicker">SpecWise · Laptop recommendations</p>
            <h1 id="hero-title" className="hero-h1 mt-6 max-w-3xl">
              Buy the laptop your work actually needs.
            </h1>
            <p className="lede mt-7">
              Tell us what you run. We turn it into hardware requirements, weigh the
              trade-offs, and rank a short list of real machines — with the reasoning
              shown.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link href="/quiz" className={buttonVariants({ size: "lg" })}>
                Start the match
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/laptops"
                className="link-rule link-rule-hover inline-flex min-h-11 items-center text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Browse the catalog
              </Link>
            </div>
            <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              ~2 minutes · no account · no paid placement
            </p>
          </div>

          <aside className="lg:col-span-5" aria-label="Current edition and scoring model">
            <div className="border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border px-5 py-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                  Catalog snapshot
                </span>
                <span className="font-mono text-[10px] text-accent">LIVE</span>
              </div>

              <div className="grid grid-cols-3 divide-x divide-border border-b border-border">
                {[
                  { label: "Machines", value: machineCount },
                  { label: "Prices", value: priceCount },
                  { label: "Regions", value: regionCount },
                ].map(({ label, value }) => (
                  <div key={label} className="px-4 py-5">
                    <p className="font-serif text-3xl leading-none text-foreground">
                      {value.toLocaleString()}
                    </p>
                    <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
                      {label}
                    </p>
                  </div>
                ))}
              </div>

              <div className="px-5 py-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                  Score anatomy
                </p>
                <ul className="mt-4 space-y-3">
                  {WEIGHTS.map(({ key, label, value }) => (
                    <li key={key}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-sm text-foreground">
                          <span className="mr-2 font-mono text-xs text-accent">{key}</span>
                          {label}
                        </span>
                        <span className="font-mono text-xs text-muted">{value}</span>
                      </div>
                      <div className="mt-1.5 h-px w-full bg-border">
                        <div
                          className="h-px bg-accent"
                          style={{ width: `${Number(value) * 100}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 border-t border-border pt-4 font-mono text-[10px] leading-relaxed text-muted">
                  Final = 0.65 W + 0.20 C + 0.15 V
                  <br />
                  {heroCatalogNote(machineCount)}
                </p>
              </div>
            </div>
          </aside>
        </div>

        <div className="mt-14 border-t border-border pt-6 lg:mt-20">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <p className="kicker">Select a starting point</p>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              {region} · {currency}
            </p>
          </div>
          <ul aria-label="Start with a workload" className="mt-4 grid border-l border-t border-border sm:grid-cols-2 lg:grid-cols-3">
            {WORKLOAD_IDS.map((workloadId) => {
              const meta = WORKLOAD_PREFILL_META[workloadId]
              return (
                <li key={workloadId} className="border-b border-r border-border">
                  <Link
                    href={buildWorkloadPrefillPath(workloadId, region, currency)}
                    className="group flex min-h-full items-start gap-3 p-4 transition-colors hover:bg-card sm:p-5"
                  >
                    <span className="flex-1">
                      <span className="block text-sm font-medium text-foreground group-hover:text-accent">
                        {meta.label}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-muted">
                        {meta.blurb}
                      </span>
                    </span>
                    <ArrowRight
                      className="mt-1 h-4 w-4 shrink-0 text-text-tertiary transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                      aria-hidden="true"
                    />
                    <span className="sr-only"> — start matching</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}
