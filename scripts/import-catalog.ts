/**
 * Bulk catalog importer (repeatable, idempotent, quality-gated).
 *
 * Usage:
 *   npx tsx scripts/import-catalog.ts <file.json> [--dry-run] [--chunk=50]
 *     [--status=active|draft|archived] [--require-image] [--require-price] [--strict]
 *
 * Input: a JSON array or { "laptops": [ ... ] } where each item is the admin
 * form shape plus an optional `prices` array (whole currency units). The file
 * is validated, deduped and chunked in `src/lib/catalog-import.ts`; each chunk
 * is written by the existing transactional `importLaptops` (upsert by
 * deterministic Brand-Model[-Variant] id).
 *
 * Committed chunks are NOT rolled back if a later chunk fails. Idempotent: a
 * re-run replays all chunks and upserts.
 *
 * `--dry-run` performs no DB connection and is safe without DATABASE_URL.
 */
import * as fs from "node:fs"
import { parseArgs } from "node:util"
import "dotenv/config"
import {
  parseCatalogFile,
  validateCatalogItems,
  chunk,
  applyQualityGates,
} from "../src/lib/catalog-import"
import type { ImportLaptopItem } from "../src/lib/db/catalog"
import type { Status } from "../src/generated/prisma/client"

const STATUSES = ["active", "draft", "archived"] as const

const USAGE = `Usage: npx tsx scripts/import-catalog.ts <file.json> [options]

Options:
  --dry-run                 Validate and report only; no DB connection.
  --chunk=<n>               Items per transaction (default 50, min 1).
  --status=<status>         active | draft | archived (default: unchanged on
                            update, "active" on create).
  --require-image           Reject items without an imageUrl.
  --require-price           Reject items without a price.
  --strict                  With --dry-run, exit 1 if any item is invalid or
                            rejected by a quality gate.
  -h, --help                Show this help.

Input: a JSON array or { "laptops": [...] } (CSV is not supported). Each item
uses the admin laptop fields plus optional "prices" (whole currency units).`

function fail(message: string): void {
  console.error(`\n${message}`)
  process.exitCode = 1
}

function printList(title: string, entries: { index: number; text: string }[]): void {
  if (entries.length === 0) return
  const shown = entries.slice(0, 20)
  console.log(`\n${title} (${entries.length}${entries.length > shown.length ? `, first ${shown.length}` : ""}):`)
  for (const e of shown) console.log(`  [${e.index}] ${e.text}`)
}

async function main(): Promise<void> {
  let values: Record<string, unknown>
  let positionals: string[]
  try {
    const parsed = parseArgs({
      allowPositionals: true,
      options: {
        "dry-run": { type: "boolean", default: false },
        chunk: { type: "string", default: "50" },
        status: { type: "string" },
        "require-image": { type: "boolean", default: false },
        "require-price": { type: "boolean", default: false },
        strict: { type: "boolean", default: false },
        help: { type: "boolean", short: "h", default: false },
      },
    })
    values = parsed.values as Record<string, unknown>
    positionals = parsed.positionals
  } catch (err) {
    fail(`${err instanceof Error ? err.message : String(err)}\n\n${USAGE}`)
    return
  }

  if (values.help === true) {
    console.log(USAGE)
    return
  }

  const file = positionals[0]
  if (!file) {
    console.error(USAGE)
    process.exitCode = 1
    return
  }

  const dryRun = values["dry-run"] === true
  const strict = values.strict === true
  const requireImage = values["require-image"] === true
  const requirePrice = values["require-price"] === true

  const chunkSize = Number(values.chunk)
  if (!Number.isInteger(chunkSize) || chunkSize < 1) {
    fail(`Invalid --chunk value "${String(values.chunk)}": expected a positive integer.`)
    return
  }

  let status: Status | undefined
  if (values.status !== undefined) {
    if (typeof values.status !== "string" || !(STATUSES as readonly string[]).includes(values.status)) {
      fail(`Invalid --status "${String(values.status)}": expected one of ${STATUSES.join(", ")}.`)
      return
    }
    status = values.status as Status
  }

  // ── Read + parse (no DB) ─────────────────────────────────────────────────
  let text: string
  try {
    text = fs.readFileSync(file, "utf8")
  } catch (err) {
    fail(`Cannot read ${file}: ${err instanceof Error ? err.message : String(err)}`)
    return
  }

  let raw: unknown[]
  try {
    raw = parseCatalogFile(text, file)
  } catch (err) {
    fail(err instanceof Error ? err.message : String(err))
    return
  }

  const { valid: validated, errors, warnings } = validateCatalogItems(raw)
  const { valid, rejected } = applyQualityGates(validated, { requireImage, requirePrice })
  const chunks = chunk(valid, chunkSize)

  console.log(`Catalog: ${file}${dryRun ? "  (DRY RUN — no DB connection)" : ""}`)
  console.log(`  parsed:   ${raw.length}`)
  console.log(`  valid:    ${validated.length} (${valid.length} after quality gates)`)
  console.log(`  errors:   ${errors.length}`)
  console.log(`  warnings: ${warnings.length}`)
  if (requireImage || requirePrice) console.log(`  rejected: ${rejected.length} (quality gates)`)
  console.log(`  chunks:   ${chunks.length} × up to ${chunkSize} items`)

  printList("Errors", errors.map(e => ({ index: e.index, text: e.error })))
  printList("Warnings", warnings.map(w => ({ index: w.index, text: w.reason })))
  printList("Rejected", rejected.map(r => ({ index: r.index, text: r.reason })))

  // ── Dry run: stop before any client is created ───────────────────────────
  if (dryRun) {
    if (strict && (errors.length > 0 || rejected.length > 0)) {
      fail("Strict mode: invalid or gate-rejected items present.")
    }
    return
  }

  // ── Real import ──────────────────────────────────────────────────────────
  if (!process.env.DATABASE_URL) {
    fail("DATABASE_URL is not set. Add it to .env (see README) or export it before running.")
    return
  }

  const { importLaptops } = await import("../src/lib/db/catalog")
  const { prisma } = await import("../src/lib/prisma")

  let imported = 0
  try {
    for (const [i, batch] of chunks.entries()) {
      const result = await importLaptops(batch as ImportLaptopItem[], { status, revalidate: false })
      if (!result.ok) {
        fail(
          `Chunk ${i + 1}/${chunks.length} failed (${result.code}): ${result.error}\n` +
            `  ${imported} item(s) from prior chunks stay committed. Fix the data, then re-run — upserts are idempotent.`
        )
        return
      }
      imported += result.imported
      console.log(`  chunk ${i + 1}/${chunks.length}: imported ${result.imported}`)
    }
    console.log(`\nDone: ${imported} item(s) written across ${chunks.length} chunk(s).`)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch(err => {
  fail(err instanceof Error ? err.message : String(err))
})
