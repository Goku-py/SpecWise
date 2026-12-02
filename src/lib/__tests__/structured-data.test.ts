import { describe, expect, it } from "vitest"
import {
  breadcrumbList,
  faqPage,
  itemList,
} from "@/lib/structured-data"
import { stringifyJsonLd } from "@/lib/jsonld"

describe("structured-data builders", () => {
  it("breadcrumbList numbers positions from 1 and uses item URLs", () => {
    const data = breadcrumbList([
      { name: "Home", url: "https://example.com/" },
      { name: "Laptops", url: "https://example.com/laptops" },
      { name: "Brand Model", url: "https://example.com/laptops/brand-model" },
    ])

    expect(data["@context"]).toBe("https://schema.org")
    expect(data["@type"]).toBe("BreadcrumbList")
    expect(data.itemListElement).toHaveLength(3)
    expect(data.itemListElement.map((e) => e.position)).toEqual([1, 2, 3])
    expect(data.itemListElement[2]).toEqual({
      "@type": "ListItem",
      position: 3,
      name: "Brand Model",
      item: "https://example.com/laptops/brand-model",
    })
  })

  it("itemList numbers positions and counts items", () => {
    const data = itemList("Best gaming laptops", [
      { name: "A", url: "https://example.com/laptops/a" },
      { name: "B", url: "https://example.com/laptops/b" },
    ])

    expect(data["@type"]).toBe("ItemList")
    expect(data.name).toBe("Best gaming laptops")
    expect(data.numberOfItems).toBe(2)
    expect(data.itemListElement.map((e) => e.position)).toEqual([1, 2])
    expect(data.itemListElement[1]).toEqual({
      "@type": "ListItem",
      position: 2,
      name: "B",
      url: "https://example.com/laptops/b",
    })
  })

  it("faqPage maps questions to accepted answers", () => {
    const data = faqPage([
      { question: "How does it rank?", answer: "With a formula." },
      { question: "Is it paid?", answer: "No." },
    ])

    expect(data["@type"]).toBe("FAQPage")
    expect(data.mainEntity).toHaveLength(2)
    expect(data.mainEntity[0]).toEqual({
      "@type": "Question",
      name: "How does it rank?",
      acceptedAnswer: { "@type": "Answer", text: "With a formula." },
    })
  })

  it("remains valid JSON after stringifyJsonLd and escapes markup in strings", () => {
    const data = faqPage([
      {
        question: "</script><script>alert(1)</script> & <b>",
        answer: "A & B",
      },
    ])
    const serialized = stringifyJsonLd(data)

    expect(serialized).not.toContain("</script>")
    expect(serialized).not.toContain("<b>")
    expect(JSON.parse(serialized)).toEqual(data)
  })
})
