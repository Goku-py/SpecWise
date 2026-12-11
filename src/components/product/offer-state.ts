/** Shared stock/expiry rules for visible pricing, purchase links and structured data. */
export interface OfferAvailability { inStock?: boolean; validUntil?: Date | string | null }
export type OfferState = "current" | "expired" | "out-of-stock"

export function offerState(offer: OfferAvailability, now = Date.now()): OfferState {
  if (offer.inStock === false) return "out-of-stock"
  if (offer.validUntil != null) {
    const expiry = new Date(offer.validUntil).getTime()
    if (!Number.isFinite(expiry) || expiry <= now) return "expired"
  }
  return "current"
}

/** Expired estimates must never advertise a purchasable offer to crawlers. */
export function offerAvailability(offer: OfferAvailability, now = Date.now()): string | null {
  const state = offerState(offer, now)
  return state === "expired" ? null : state === "out-of-stock" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock"
}
