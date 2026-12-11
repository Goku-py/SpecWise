/** Bounded provider search. Only an existing pinned product URL proves identity;
 * similar product names or a first search result never authorize a price write. */
import { REGIONS } from "@/lib/regions"

export interface PriceOffer {
  region: string
  retailer: string
  currency: string
  price: number
  url: string
  inStock?: boolean
}
export interface LaptopIdentity { brand: string; model: string; variant: string | null }
export interface VerifiedOfferIdentity { region: string; retailer: string; url: string | null }
export interface OffersResult { offers: PriceOffer[]; error: string | null; rejected?: number }
export interface FetchOffersOptions {
  rateLimitMs?: number
  timeoutMs?: number
  deadline?: number
  verifiedOffers?: VerifiedOfferIdentity[]
}

/** Keep identity-bearing query parameters; remove only known tracking fields. */
export function productUrlIdentity(value: unknown): string | null {
  if (typeof value !== "string") return null
  try {
    const url = new URL(value)
    if (url.protocol !== "https:" || url.username || url.password) return null
    if (url.pathname === "/" || /\/(?:search|s|browse)\/?$/i.test(url.pathname)) return null
    url.hash = ""
    for (const key of [...url.searchParams.keys()]) {
      if (/^(?:utm_.+|tag|ref|ref_|affiliate|affid)$/i.test(key)) url.searchParams.delete(key)
    }
    url.searchParams.sort()
    url.pathname = url.pathname.replace(/\/+$/, "")
    return url.toString()
  } catch { return null }
}

interface RawOffer { seller?: unknown; price?: unknown; currency?: unknown; url?: unknown; in_stock?: unknown; inStock?: unknown }

/** Pure boundary: an offer must match retailer, region, currency and pinned URL. */
export function verifiedPriceOffer(raw: RawOffer, country: string, known: VerifiedOfferIdentity[]): PriceOffer | null {
  if (typeof raw.seller !== "string" || typeof raw.currency !== "string" || typeof raw.price !== "number") return null
  if (!Number.isFinite(raw.price) || raw.price <= 0 || raw.price > 100_000_000) return null
  const roundedPrice = Math.round(raw.price)
  if (roundedPrice < 1) return null
  const region = REGIONS.find(r => r.code === country.toUpperCase())
  if (!region || raw.currency.toUpperCase() !== region.currency) return null
  const retailer = region.retailers.find(r => r.toLowerCase() === (raw.seller as string).toLowerCase())
  const identity = productUrlIdentity(raw.url)
  if (!retailer || !identity || !known.some(k => k.region === region.code && k.retailer.toLowerCase() === retailer.toLowerCase() && productUrlIdentity(k.url) === identity)) return null
  const stock = typeof raw.inStock === "boolean" ? raw.inStock : typeof raw.in_stock === "boolean" ? raw.in_stock : undefined
  return { region: region.code, retailer, currency: region.currency, price: roundedPrice, url: raw.url as string, ...(stock !== undefined ? { inStock: stock } : {}) }
}

export async function fetchOffersForLaptop(laptop: LaptopIdentity, opts: FetchOffersOptions = {}): Promise<OffersResult> {
  const key = process.env.PRICESAPI_API_KEY
  if (!key) return { offers: [], error: null }
  const known = opts.verifiedOffers ?? []
  const countries = [...new Set(known.filter(k => productUrlIdentity(k.url)).map(k => k.region.toLowerCase()))]
  if (!countries.length) return { offers: [], error: null, rejected: 0 }
  const query = [laptop.brand, laptop.model, laptop.variant].filter(Boolean).join(" ")
  const deadline = opts.deadline ?? Date.now() + 20_000
  const offers: PriceOffer[] = []
  let failures = 0
  let attempted = 0
  let rejected = 0
  for (const country of countries) {
    if (Date.now() >= deadline) break
    if (attempted && opts.rateLimitMs) await new Promise(resolve => setTimeout(resolve, Math.min(opts.rateLimitMs!, Math.max(0, deadline - Date.now()))))
    const remaining = deadline - Date.now()
    if (remaining <= 0) break
    attempted++
    try {
      const url = `https://api.pricesapi.io/api/v1/products/search?q=${encodeURIComponent(query)}&country=${country}&limit=3&offers_limit=5`
      const response = await fetch(url, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(Math.max(1, Math.min(opts.timeoutMs ?? 3000, remaining))) })
      if (!response.ok) { failures++; continue }
      const body = await response.json() as { data?: { products?: Array<{ offers?: RawOffer[] }> } }
      const products = body?.data?.products
      if (!Array.isArray(products)) { failures++; continue }
      for (const product of products) {
        if (!Array.isArray(product?.offers)) continue
        for (const raw of product.offers) {
          if (!raw || typeof raw !== "object") { rejected++; continue }
          const offer = verifiedPriceOffer(raw, country, known)
          if (offer) offers.push(offer)
          else rejected++
        }
      }
    } catch { failures++ }
  }
  // Duplicate offers never apply in provider order: preserve the lowest verified
  // price for a retailer while keeping the exact same pinned identity.
  const unique = new Map<string, PriceOffer>()
  for (const offer of offers) {
    const id = `${offer.region}|${offer.retailer}`
    const previous = unique.get(id)
    if (!previous || offer.price < previous.price) unique.set(id, offer)
  }
  return { offers: [...unique.values()], rejected, error: attempted > 0 && failures === attempted ? "Price provider unavailable" : null }
}
