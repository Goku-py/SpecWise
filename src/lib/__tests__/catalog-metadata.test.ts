import { describe, expect, it } from "vitest"
import { catalogPageMeta } from "@/lib/catalog-metadata"

describe("catalogPageMeta", () => {
  it("leaves page 1 canonical and indexable", () => {
    const meta = catalogPageMeta(1, 56, false)
    expect(meta.page).toBe(1)
    expect(meta.lastPage).toBe(3)
    expect(meta.canonical).toBe("/laptops")
    expect(meta.noindex).toBe(false)
    expect(meta.title).toBe("Browse Laptops - SpecWise")
  })

  it("self-canonicalizes a real page", () => {
    const meta = catalogPageMeta(2, 56, false)
    expect(meta.page).toBe(2)
    expect(meta.canonical).toBe("/laptops?page=2")
    expect(meta.noindex).toBe(false)
    expect(meta.title).toContain("Page 2")
  })

  it("clamps an out-of-range page and keeps it out of the index", () => {
    const meta = catalogPageMeta(999, 56, false)
    expect(meta.page).toBe(3)
    expect(meta.canonical).toBe("/laptops")
    expect(meta.noindex).toBe(true)
    expect(meta.title).toContain("Page 3")
    expect(meta.title).not.toContain("999")
  })

  it("canonicalizes and noindexes search URLs", () => {
    const meta = catalogPageMeta(2, 56, true)
    expect(meta.canonical).toBe("/laptops")
    expect(meta.noindex).toBe(true)
  })

  it("handles an empty catalog", () => {
    const meta = catalogPageMeta(5, 0, false)
    expect(meta.page).toBe(1)
    expect(meta.lastPage).toBe(1)
    expect(meta.canonical).toBe("/laptops")
    expect(meta.noindex).toBe(true)
  })
})
