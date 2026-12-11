import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { LAPTOP_FIELDS } from "@/lib/laptop-fields"

vi.mock("@/app/admin/actions", () => ({
  createLaptopAction: async () => null,
  updateLaptopAction: async () => null,
}))

import { LaptopForm } from "../laptop-form"

describe("admin field accessibility", () => {
  it("connects each label to its actual form control and keeps every catalog field editable", () => {
    const html = renderToStaticMarkup(createElement(LaptopForm, { mode: "create" }))
    for (const field of LAPTOP_FIELDS) {
      expect(html).toMatch(new RegExp('<(?:input|select|textarea)[^>]*id="laptop-' + field.name + '"'))
      expect(html).toContain('for="laptop-' + field.name + '"')
      expect(html.match(new RegExp('name="' + field.name + '"', "g"))).toHaveLength(1)
      if (field.help) expect(html).toContain('aria-describedby="laptop-' + field.name + '-help"')
    }
  })
})
