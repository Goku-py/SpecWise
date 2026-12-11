import { describe, expect, it } from "vitest"
import { offerAvailability, offerState } from "../offer-state"

const now = Date.UTC(2026, 11, 11)

describe("offer availability across product UI and structured data", () => {
  it("does not advertise expired or malformed expiry dates as purchasable", () => {
    for (const validUntil of ["2026-12-10T23:59:59Z", new Date(now), "invalid"]) {
      expect(offerState({ inStock: true, validUntil }, now)).toBe("expired")
      expect(offerAvailability({ inStock: true, validUntil }, now)).toBeNull()
    }
  })
  it("keeps stock state explicit when an out-of-stock offer also expired", () => {
    const offer = { inStock: false, validUntil: "2026-01-01" }
    expect(offerState(offer, now)).toBe("out-of-stock")
    expect(offerAvailability(offer, now)).toBe("https://schema.org/OutOfStock")
  })
  it("allows a current offer and preserves the legacy no-expiry convention", () => {
    for (const offer of [{ inStock: true, validUntil: "2026-12-12" }, { validUntil: null }]) {
      expect(offerState(offer, now)).toBe("current")
      expect(offerAvailability(offer, now)).toBe("https://schema.org/InStock")
    }
  })
})
