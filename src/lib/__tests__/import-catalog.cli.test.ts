/**
 * CLI smoke tests for scripts/import-catalog.ts (spawned, not imported).
 *
 * `--dry-run` must succeed without touching the DB: DATABASE_URL points at a
 * dead Postgres, so any client/connection attempt would fail or hang. Temp
 * fixtures live under os.tmpdir() and are removed afterwards.
 */
import { spawnSync } from "node:child_process"
import * as fs from "node:fs"
import * as os from "node:os"
import * as path from "node:path"
import { describe, expect, it } from "vitest"

const SCRIPT = path.join(process.cwd(), "scripts", "import-catalog.ts")
const BOGUS_DB = "postgresql://bogus@127.0.0.1:1/none"
const NPX = process.platform === "win32" ? "npx.cmd" : "npx"

const LAPTOP = {
  brand: "Fixture",
  model: "DryRun 14",
  os: "Windows 11",
  cpuBrand: "Intel",
  cpuFamily: "Core i7-1360P",
  ramAmount: 16,
  storageAmount: 512,
  storageType: "SSD",
  displaySize: 14,
  imageUrl: "https://images.unsplash.com/photo-1617294864710-ff63b9ea49b6?w=400",
  prices: [{ region: "US", retailer: "Amazon", price: 999, url: "https://example.com/p/1" }],
}

/** Runs the script through npx; quoting args keeps temp paths with spaces working. */
function run(file: string): { status: number | null; output: string; elapsedMs: number } {
  // Single quoted command string: avoids DEP0190 (shell + args array escaping).
  const command = `${NPX} tsx "${SCRIPT}" "${file}" --dry-run`
  const started = Date.now()
  const result = spawnSync(command, {
    encoding: "utf8",
    shell: true,
    timeout: 25_000,
    env: { ...process.env, DATABASE_URL: BOGUS_DB },
  })
  return {
    status: result.status,
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`,
    elapsedMs: Date.now() - started,
  }
}

describe("import-catalog CLI", () => {
  it("--dry-run validates the fixture without a DB", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specwise-import-cli-"))
    try {
      const file = path.join(dir, "catalog.json")
      fs.writeFileSync(file, JSON.stringify([LAPTOP]))
      const { status, output } = run(file)

      expect(status).toBe(0)
      expect(output).toContain("DRY RUN")
      expect(output).toMatch(/valid:\s+1/)
      expect(output).toMatch(/errors:\s+0/)
      // A real client/connection attempt against the dead URL would fail the run.
      expect(output).toContain("chunks:")
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  it("rejects a .csv file with a clear shape error", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specwise-import-cli-"))
    try {
      const file = path.join(dir, "catalog.csv")
      fs.writeFileSync(file, "brand,model\nAcme,Ultra")
      const { status, output } = run(file)

      expect(status).toBe(1)
      expect(output).toContain("CSV is not supported")
      expect(output).toContain("Expected a JSON array")
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})
