import { describe, expect, it } from "vitest"
import {
  CATALOG_PAGE_SIZE,
  clampPage,
  pageCount,
  pageRange,
  parsePageParam,
} from "@/lib/catalog-page"

describe("CATALOG_PAGE_SIZE", () => {
  it("is 24", () => {
    expect(CATALOG_PAGE_SIZE).toBe(24)
  })
})

describe("parsePageParam", () => {
  it("defaults to 1 for missing, empty, invalid, fractional and non-positive input", () => {
    expect(parsePageParam(undefined)).toBe(1)
    expect(parsePageParam("")).toBe(1)
    expect(parsePageParam("abc")).toBe(1)
    expect(parsePageParam("0")).toBe(1)
    expect(parsePageParam("-3")).toBe(1)
    expect(parsePageParam("2.5")).toBe(1)
    expect(parsePageParam("NaN")).toBe(1)
  })

  it("accepts positive integers and the first value of a repeated param", () => {
    expect(parsePageParam("1")).toBe(1)
    expect(parsePageParam("7")).toBe(7)
    expect(parsePageParam(["3", "9"])).toBe(3)
    expect(parsePageParam(["nope", "9"])).toBe(1)
  })
})

describe("pageCount", () => {
  it("is at least 1 even for an empty catalog", () => {
    expect(pageCount(0, 24)).toBe(1)
    expect(pageCount(1, 24)).toBe(1)
    expect(pageCount(24, 24)).toBe(1)
    expect(pageCount(25, 24)).toBe(2)
    expect(pageCount(56, 24)).toBe(3)
  })
})

describe("pageRange", () => {
  it("returns the 1-based inclusive range for a page", () => {
    expect(pageRange(1, 24, 56)).toEqual({ start: 1, end: 24 })
    expect(pageRange(2, 24, 56)).toEqual({ start: 25, end: 48 })
    expect(pageRange(3, 24, 56)).toEqual({ start: 49, end: 56 })
  })

  it("clamps out-of-range pages and floors bad pages at the first row", () => {
    expect(pageRange(99, 24, 56)).toEqual({ start: 49, end: 56 })
    expect(pageRange(0, 24, 56)).toEqual({ start: 1, end: 24 })
  })

  it("is empty when the catalog is empty", () => {
    expect(pageRange(1, 24, 0)).toEqual({ start: 0, end: 0 })
  })
})

describe("clampPage", () => {
  it("clamps before the value can reach a query offset", () => {
    expect(clampPage(1, 56, 24)).toBe(1)
    expect(clampPage(2, 56, 24)).toBe(2)
    expect(clampPage(3, 56, 24)).toBe(3)
    expect(clampPage(999, 56, 24)).toBe(3)
    expect(clampPage(Number.MAX_SAFE_INTEGER, 56, 24)).toBe(3)
    expect(clampPage(0, 56, 24)).toBe(1)
    expect(clampPage(1, 0, 24)).toBe(1)
  })
})
