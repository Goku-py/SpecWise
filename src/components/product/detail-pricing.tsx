"use client"

import { useMemo } from "react"
import { BuyButton } from "./buy-button"
import { formatPrice } from "@/lib/utils"
import { useClientRegion } from "@/lib/region-store"
import { getRegion } from "@/lib/regions"
import { offerState, type OfferAvailability } from "./offer-state"

export interface DetailPriceRow extends OfferAvailability {
  retailer: string; region: string; currency: string; price: number;
  url: string | null; affiliateUrl: string | null; href: string | null;
}
interface PricingProps { rows: DetailPriceRow[]; initialRegion?: string; available?: boolean }

export function DetailPriceLine({ rows, initialRegion = "US", available = true }: PricingProps) {
  const region = useClientRegion(getRegion(initialRegion))
  const local = useMemo(() => rows.filter(r => r.region === region.code), [rows, region.code])
  const current = local.filter(r => offerState(r) === "current")
  const shown = current.length ? current : local
  if (!available) return <p className="mt-4 text-base font-medium text-accent-warning">This listing is no longer available.</p>
  if (!shown.length) return <p className="mt-4 text-base text-muted">Price unavailable in {region.label}</p>
  const prices = shown.map(r => r.price)
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  return <div className="mt-4">
    <p className="text-sm text-muted">{current.length ? "Regional price" : "Last listed price"}</p>
    <p className="mt-1 text-3xl font-semibold tracking-tight">{min === max ? formatPrice(min, shown[0].currency) : formatPrice(min, shown[0].currency) + " – " + formatPrice(max, shown[0].currency)}</p>
    {!current.length && <p className="mt-2 text-sm text-accent-warning">No current in-stock offer. Check availability before buying.</p>}
  </div>
}

export function DetailPricingTable({ rows, initialRegion = "US", available = true }: PricingProps) {
  const region = useClientRegion(getRegion(initialRegion))
  const local = useMemo(() => rows.filter(r => r.region === region.code), [rows, region.code])
  return (
    <section className="mt-10 overflow-hidden rounded-[8px] border border-border bg-card" aria-labelledby="retailer-prices">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-border px-6 py-5"><h2 id="retailer-prices" className="text-xl font-semibold">Prices & availability</h2><span className="text-sm text-muted">{region.label}</span></div>
      {!local.length ? <p className="px-6 py-6 text-base leading-relaxed text-muted">No regional retailer prices yet. This model is available to explore for its specifications; we do not invent a price.</p> : <ul className="divide-y divide-border">{local.map((p, i) => {
        const state = offerState(p)
        const canBuy = available && state === "current"
        return <li key={p.retailer + "-" + p.region + "-" + i} className="flex flex-wrap items-center justify-between gap-5 px-6 py-5">
          <div><h3 className="text-base font-semibold">{p.retailer}</h3><p className={"mt-1 text-sm " + (state === "current" && available ? "text-muted" : "text-accent-warning")}>{!available ? "Listing unavailable" : state === "expired" ? "Price may be outdated" : state === "out-of-stock" ? "Out of stock" : "In stock · confirm at retailer"}</p></div>
          <div className="flex flex-wrap items-center gap-5"><p className="text-xl font-semibold">{formatPrice(p.price, p.currency)}</p>{canBuy && p.href ? <BuyButton href={p.href} label="View offer ↗" /> : <span className="text-sm text-muted">{canBuy ? "Retailer link unavailable" : "Offer unavailable"}</span>}</div>
        </li>
      })}</ul>}
      <p className="border-t border-border px-6 py-4 text-sm leading-relaxed text-muted">Prices and stock can change. Always confirm the configuration and final price with the retailer.</p>
    </section>
  )
}
