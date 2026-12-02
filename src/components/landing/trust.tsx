interface TrustProps {
  laptopCount: number
  priceCount: number
  regionCount: number
}

/** Honest-limits trailing copy: live counts always, growing-catalog note when empty. */
export function honestLimitsCopy(laptopCount: number): string {
  const base = "Counts are live from the catalog right now."
  if (laptopCount === 0) {
    return `${base} The catalog is growing — matching runs against whatever is live.`
  }
  return base
}

const ROWS = [
  {
    index: "01",
    title: "No paid placement",
    body: "We do not currently use affiliate links. If we add them, they will never influence which machines rank or in what order. The matcher never sees them.",
    tag: "Scoring firewall",
  },
  {
    index: "02",
    title: "Explained ranking",
    body: "Every pick shows its strengths, compromises and conflicting preferences. The reasoning is part of the result, not hidden behind a score.",
    tag: "Evidence shown",
  },
  {
    index: "03",
    title: "Honest limits",
    body: "Missing specs, stale prices and relaxed constraints are labelled, never filled with estimates. What we do not know stays visible.",
    tag: "Live counts",
  },
] as const

/**
 * Trust — a public evidence ledger. Strong statement left, ruled rows right,
 * live counts in the footer. No badges, no seals.
 */
export function Trust({ laptopCount, priceCount, regionCount }: TrustProps) {
  return (
    <section id="trust" aria-labelledby="trust-title" className="border-b border-border">
      <div className="mx-auto max-w-[88rem] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow mb-5">Trust</p>
            <h2 id="trust-title" className="max-w-sm text-heading text-foreground">
              Rankings are never sold.
            </h2>
            <p className="lede mt-5">
              Matching runs on spec sheets and your workload profile. Commissions
              never touch the ranking — the price you pay does, through Value.
            </p>
            <p className="mt-6 font-mono text-[10px] uppercase leading-relaxed tracking-[0.14em] text-muted">
              {laptopCount.toLocaleString()} machines · {priceCount.toLocaleString()} price points ·{" "}
              {regionCount.toLocaleString()} regions
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {honestLimitsCopy(laptopCount)}
            </p>
          </div>

          <div className="lg:col-span-8">
            <div className="border-t border-border">
              {ROWS.map((row) => (
                <div
                  key={row.title}
                  className="grid gap-3 border-b border-border py-6 sm:grid-cols-12 sm:items-baseline sm:gap-6"
                >
                  <h3 className="text-base font-semibold text-foreground sm:col-span-4">
                    {row.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted sm:col-span-7">{row.body}</p>
                  <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-text-tertiary sm:col-span-1 sm:text-right">
                    {row.tag}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
