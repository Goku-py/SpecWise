import { describe, expect, it } from "vitest"
import { normalizeDatabaseUrl } from "@/lib/database-url"

describe("normalizeDatabaseUrl", () => {
  it("adds the libpq compatibility flag to legacy sslmode aliases", () => {
    expect(normalizeDatabaseUrl("postgresql://u:p@host/db?sslmode=require")).toBe(
      "postgresql://u:p@host/db?sslmode=require&uselibpqcompat=true"
    )
    expect(normalizeDatabaseUrl("postgresql://u:p@host/db?sslmode=prefer")).toContain(
      "uselibpqcompat=true"
    )
    expect(normalizeDatabaseUrl("postgresql://u:p@host/db?sslmode=verify-ca")).toContain(
      "uselibpqcompat=true"
    )
  })

  it("preserves other query parameters and does not duplicate the flag", () => {
    expect(
      normalizeDatabaseUrl("postgresql://u:p@host/db?pgbouncer=true&sslmode=require")
    ).toBe("postgresql://u:p@host/db?pgbouncer=true&sslmode=require&uselibpqcompat=true")
    expect(
      normalizeDatabaseUrl("postgresql://u:p@host/db?sslmode=require&uselibpqcompat=true")
    ).toBe("postgresql://u:p@host/db?sslmode=require&uselibpqcompat=true")
  })

  it("leaves verify-full and missing URLs untouched", () => {
    const strict = "postgresql://u:p@host/db?sslmode=verify-full"
    expect(normalizeDatabaseUrl(strict)).toBe(strict)
    expect(normalizeDatabaseUrl(undefined)).toBeUndefined()
    expect(normalizeDatabaseUrl("postgresql://u:p@host/db")).toBe("postgresql://u:p@host/db")
  })
})
