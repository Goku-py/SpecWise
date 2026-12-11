import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { invalidateCatalogCache } from "@/lib/catalog-cache"
import { upsertLaptopPrice } from "@/lib/db/catalog"
import { fetchOffersForLaptop, type LaptopIdentity } from "@/lib/price-sync"
import { verifyBearerToken } from "@/lib/cron-auth"

export const dynamic = "force-dynamic"
export const maxDuration = 60

function boundedNumber(raw: string | undefined, fallback: number, min: number, max: number): number {
  const value = Number(raw ?? fallback)
  return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.floor(value))) : fallback
}

/** Claim + record an attempt atomically. Failed and unpriced rows rotate too.
 * Snapshot history never doubles as queue state. Concurrent invocations skip
 * locked laptops, then see the committed attempt cooldown on their next claim. */
async function claimLaptop(): Promise<(LaptopIdentity & { id: string }) | null> {
  return prisma.$transaction(async tx => {
    const rows = await tx.$queryRaw<Array<LaptopIdentity & { id: string }>>`
      SELECT l.id, l.brand, l.model, l.variant FROM "Laptop" l
      LEFT JOIN "PriceSyncState" s ON s."laptopId" = l.id
      WHERE l.status = 'active'
        AND (s."attemptedAt" IS NULL OR s."attemptedAt" < now() - interval '1 hour')
      ORDER BY s."attemptedAt" ASC NULLS FIRST, l.id ASC
      LIMIT 1 FOR UPDATE OF l SKIP LOCKED`
    const laptop = rows[0]
    if (!laptop) return null
    await tx.$executeRaw`
      INSERT INTO "PriceSyncState" ("laptopId", "attemptedAt") VALUES (${laptop.id}, now())
      ON CONFLICT ("laptopId") DO UPDATE SET "attemptedAt" = EXCLUDED."attemptedAt"`
    return laptop
  })
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (secret && !verifyBearerToken(request, secret)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!secret && process.env.NODE_ENV === "production") return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 403 })
  if (!process.env.PRICESAPI_API_KEY) return NextResponse.json({ processed: 0, configured: false, note: "Price provider is not configured; no prices changed." })

  const limit = boundedNumber(process.env.PRICE_SYNC_BATCH, 20, 1, 100)
  const duration = boundedNumber(process.env.PRICE_SYNC_BUDGET_MS, 45_000, 1000, 45_000)
  const deadline = Date.now() + duration
  const concurrency = boundedNumber(process.env.PRICE_SYNC_CONCURRENCY, 3, 1, 4)
  const apply = process.env.PRICE_SYNC_APPLY !== "false"
  let claimed = 0
  let processed = 0
  let snapshotsWritten = 0
  let pricesUpdated = 0
  let errors = 0
  let rejected = 0
  let queueUnavailable = false

  async function worker() {
    while (Date.now() < deadline && claimed < limit && !queueUnavailable) {
      // Reserve a slot synchronously before yielding to other workers.
      claimed++
      let laptop: Awaited<ReturnType<typeof claimLaptop>>
      try { laptop = await claimLaptop() }
      catch { queueUnavailable = true; return }
      if (!laptop) return
      processed++
      try {
        const current = await prisma.laptopPrice.findMany({ where: { laptopId: laptop.id } })
        if (current.length) {
          const snapshot = await prisma.priceSnapshot.createMany({ data: current.map(p => ({
            laptopId: laptop.id, retailer: p.retailer, region: p.region,
            priceCents: Math.round(p.price * 100), currency: p.currency, inStock: p.inStock,
          })) })
          snapshotsWritten += snapshot.count
        }
        const result = await fetchOffersForLaptop(laptop, { deadline, verifiedOffers: current })
        rejected += result.rejected ?? 0
        if (result.error) { errors++; continue }
        let wrote = false
        if (apply) for (const offer of result.offers) {
          const original = current.find(p => p.region === offer.region && p.retailer === offer.retailer)
          if (!original) continue
          const write = await upsertLaptopPrice({
            ...offer, laptopId: laptop.id,
            // Keep signed links; provider search does not authorize replacement.
            affiliateUrl: original.affiliateUrl,
            // A verified refresh remains current for at most 24 hours. Missing
            // stock data preserves the known stock flag, never fabricates true.
            inStock: offer.inStock ?? original.inStock,
            validUntil: new Date(Date.now() + 24 * 60 * 60 * 1000),
          }, { revalidate: false })
          if (write.ok) { pricesUpdated++; wrote = true }
          else errors++
        }
        if (wrote) await prisma.$executeRaw`UPDATE "PriceSyncState" SET "succeededAt" = now() WHERE "laptopId" = ${laptop.id}`
      } catch { errors++ }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()))
  if (pricesUpdated) invalidateCatalogCache()
  if (queueUnavailable) return NextResponse.json({ error: "Price sync queue unavailable. Apply the PriceSyncState migration and verify database connectivity.", processed, errors }, { status: 503 })
  return NextResponse.json({ processed, snapshotsWritten, pricesUpdated, errors, rejected, configured: true, mode: apply ? "apply" : "snapshot-only", budgetExhausted: Date.now() >= deadline })
}
