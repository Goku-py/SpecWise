"use client"

import { useMemo } from "react"
import { ExternalLink } from "lucide-react"
import { BuyButton } from "./buy-button"
import { formatPrice } from "@/lib/utils"
import { useClientRegion } from "@/lib/region-store"
import { getRegion } from "@/lib/regions"

/**
 * Region-reactive pricing for the laptop detail page.
 *
 * The page itself stays ISR/static (SEO + canonical URLs), so prices render
 * with the "US" server snapshot during SSR/hydration and switch to the
 * visitor's actual region immediately after mount. When the visitor changes
 * region in the header, both components re-render instantly — no reload, no
 * stale currency (issue #4).
 *
 * Only the SELECTED region's rows are shown, all formatted in that region's
 * currency — never a mix of currencies (issue #3).
 */

export interface DetailPriceRow {
  retailer: string
  region: string
  currency: string
  price: number
  url: string | null
  affiliateUrl: string | null
  href: string | null
}

const US = getRegion("US")

/** Hero price line: min–max of the selected region's offers. */
export function DetailPriceLine({ rows }: { rows: DetailPriceRow[] }) {
  const region = useClientRegion(US)
  const local = useMemo(
    () => rows.filter(r => r.region === region.code),
    [rows, region.code]
  )
  if (local.length === 0) {
    return (
      <p className="mt-4 flex flex-wrap items-baseline gap-2">
        <span className="data-label">Regional price</span>
        <span className="font-mono text-sm text-muted">Price unavailable — no regional data yet</span>
      </p>
    )
  }

  const prices = local.map(r => r.price)
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  const currency = local[0].currency

  return (
    <p className="mt-4 flex flex-wrap items-baseline gap-2">
      <span className="data-label">Regional price</span>
      <span className="font-mono text-xl font-medium text-foreground">
        {min === max
          ? formatPrice(min, currency)
          : `${formatPrice(min, currency)} – ${formatPrice(max, currency)}`}
      </span>
    </p>
  )
}

/** "Pricing by Retailer" table, scoped to the selected region. */
export function DetailPricingTable({ rows }: { rows: DetailPriceRow[] }) {
  const region = useClientRegion(US)
  const local = useMemo(
    () => rows.filter(r => r.region === region.code),
    [rows, region.code]
  )
  if (local.length === 0) {
    return (
      <section className="mt-8 border border-border bg-card">
        <div className="border-b border-border px-5 py-3">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            Pricing by retailer
          </h2>
        </div>
        <p className="px-5 py-4 text-sm leading-relaxed text-muted">
          No regional retailer prices yet. We never fill a missing price with an
          estimate — this model stays visible for its specs.
        </p>
      </section>
    )
  }

  return (
    <section className="mt-8 border border-border bg-card">
      <div className="flex items-baseline justify-between gap-3 border-b border-border px-5 py-3">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
          Pricing by retailer
        </h2>
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-text-tertiary">
          {region.label}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th className="px-5 py-2.5 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-muted">
                Retailer
              </th>
              <th className="px-5 py-2.5 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-muted">
                Price
              </th>
              <th className="px-5 py-2.5 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-muted">
                Offer
              </th>
            </tr>
          </thead>
          <tbody>
            {local.map((p) => (
              <tr key={`${p.retailer}-${p.region}`} className="border-b border-border last:border-0">
                <td className="px-5 py-3 font-medium text-foreground">{p.retailer}</td>
                <td className="px-5 py-3 font-mono text-sm text-foreground">
                  {formatPrice(p.price, p.currency)}
                </td>
                <td className="px-5 py-3">
                  <BuyButton
                    plain
                    href={p.href}
                    className="inline-flex min-h-9 items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-accent transition hover:text-accent-hover"
                    label={
                      <>
                        View <ExternalLink className="h-3 w-3" />
                      </>
                    }
                  />
                  {!p.href && (
                    <span className="font-mono text-[10px] uppercase text-muted">No link</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
