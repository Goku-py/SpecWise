import { describe, expect, it } from "vitest"
import {
  cleanModelName,
  friendlyConfiguration,
  friendlyUseCase,
} from "@/lib/laptop-display"

describe("cleanModelName", () => {
  it("removes trailing SKU codes and edition noise", () => {
    expect(cleanModelName("Pro 14 Plus PB14250")).toBe("Pro 14 Plus")
    expect(cleanModelName("ThinkPad T14 Gen 6 Intel 21QG000SBM")).toBe("ThinkPad T14 Gen 6")
    expect(cleanModelName("EliteBook 8 G2i 16 DM0P2UA#ABA")).toBe("EliteBook 8 G2i 16")
    expect(cleanModelName("Nitro V15 ANV15-52-778V")).toBe("Nitro V15")
    expect(cleanModelName("Surface Laptop 13.8-inch (7th Edition)")).toBe("Surface Laptop 13.8-inch")
    expect(cleanModelName("MacBook Air (13-inch, M4, 2025)")).toBe("MacBook Air 13-inch M4")
  })

  it("keeps marketing generation tokens", () => {
    expect(cleanModelName("MacBook Air M4")).toBe("MacBook Air M4")
    expect(cleanModelName("XPS 13 9350")).toBe("XPS 13 9350")
  })
})

describe("friendlyUseCase", () => {
  it("labels gaming, work, creative, and everyday machines", () => {
    expect(friendlyUseCase({ brand: "ASUS", model: "ROG Zephyrus G14" })).toBe("Gaming laptop")
    expect(friendlyUseCase({ brand: "Lenovo", model: "ThinkPad T14 Gen 6" })).toBe("Work laptop")
    expect(friendlyUseCase({ brand: "Apple", model: "MacBook Pro 14 M4 Pro" })).toBe("Creative laptop")
    expect(friendlyUseCase({ brand: "Microsoft", model: "Surface Pro 11" })).toBe("2-in-1 tablet")
    expect(friendlyUseCase({ brand: "Acer", model: "Aspire 5", displaySize: 15.6, weight: 1.8 })).toBe("Everyday laptop")
  })
})

describe("friendlyConfiguration", () => {
  it("turns raw numbers into a plain configuration line", () => {
    expect(friendlyConfiguration({ ramAmount: 16, storageAmount: 512, displaySize: 14 })).toBe(
      "14-inch · 16GB memory · 512GB storage"
    )
    expect(friendlyConfiguration({ ramAmount: 32, storageAmount: 1024 })).toBe(
      "32GB memory · 1TB storage"
    )
    expect(friendlyConfiguration({})).toBeNull()
  })
})
