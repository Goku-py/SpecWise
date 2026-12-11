import { describe, expect, it, vi } from "vitest"
vi.mock("@/lib/prisma", () => ({ prisma: {} }))
vi.mock("@/lib/catalog-cache", () => ({ invalidateCatalogCache: vi.fn() }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
import { LaptopFormSchema, ImportPriceSchema, LAPTOP_INTEGER_FIELDS } from "@/lib/laptop-fields"
import { validateLaptopPatch } from "@/lib/db/catalog"
const valid = { brand: "Test", model: "Laptop", os: "Windows 11", cpuBrand: "Intel", cpuFamily: "Core", ramAmount: 16, storageAmount: 512, storageType: "SSD", displaySize: 13.3 }

describe("catalog numeric writes match Prisma column types", () => {
  it.each(["ramAmount", "storageAmount", "cpuCores", "displayRefreshRate", "batteryLife"])("rejects fractional %s before a database write", field => {
    expect(LaptopFormSchema.safeParse({ ...valid, [field]: 4.5 }).success).toBe(false)
    expect(validateLaptopPatch({ [field]: 4.5 }).error).toMatch(/whole number/)
  })
  it.each([...LAPTOP_INTEGER_FIELDS, "weight", "displaySize", "reviewScore"])("rejects negative PATCH %s", field => {
    expect(validateLaptopPatch({ [field]: -1 }).error).toBeDefined()
  })
  it("preserves legitimate decimal screen size, weight and review scores", () => {
    const input = { ...valid, weight: 1.25, reviewScore: 8.7 }
    expect(LaptopFormSchema.safeParse(input).success).toBe(true)
    expect(validateLaptopPatch({ displaySize: 13.3, weight: 1.25, reviewScore: 8.7 }).error).toBeUndefined()
  })
  it("rejects zero capacities and values outside supported ranges", () => {
    expect(LaptopFormSchema.safeParse({ ...valid, ramAmount: 0 }).success).toBe(false)
    expect(validateLaptopPatch({ storageAmount: 0 }).error).toBeDefined()
    expect(validateLaptopPatch({ cpuCores: 2_147_483_648 }).error).toBeDefined()
    expect(validateLaptopPatch({ reviewScore: 11 }).error).toBeDefined()
  })
  it.each(["abc", true, null, NaN, Infinity])("preserves stable numeric type errors for %s", value => {
    expect(validateLaptopPatch({ reviewScore: value }).error).toBe("Field reviewScore must be a number")
  })
  it("does not coerce booleans or arrays into numeric specifications", () => {
    expect(LaptopFormSchema.safeParse({ ...valid, cpuCores: true }).success).toBe(false)
    expect(LaptopFormSchema.safeParse({ ...valid, batteryLife: [] }).success).toBe(false)
    expect(LaptopFormSchema.safeParse({ ...valid, ramAmount: true }).success).toBe(false)
  })
  it("keeps unknown optional numbers nullable and accepts FormData strings", () => {
    expect(LaptopFormSchema.parse({ ...valid, ramAmount: "16", cpuCores: "", weight: "" })).toMatchObject({ ramAmount: 16, cpuCores: null, weight: null })
  })
})
describe("regional offer import contract", () => {
  it("rejects mismatched currencies instead of reinterpreting a numeric price", () => {
    expect(ImportPriceSchema.safeParse({ region: "IN", retailer: "Amazon", price: 60000, currency: "USD" }).success).toBe(false)
    expect(ImportPriceSchema.safeParse({ region: "IN", retailer: "Amazon", price: 60000, currency: "INR" }).success).toBe(true)
  })
  it("allows an omitted currency for the region default but never a fabricated free offer", () => {
    expect(ImportPriceSchema.safeParse({ region: "IN", retailer: "Amazon", price: 60000 }).success).toBe(true)
    expect(ImportPriceSchema.safeParse({ region: "US", retailer: "Amazon", price: 0 }).success).toBe(false)
  })
})
