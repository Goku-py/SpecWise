import { NextResponse } from "next/server"
import { withLogging } from "@/lib/logger"
import { prisma } from "@/lib/prisma"
import { verifyAdminApiKey } from "@/lib/admin-auth"
import { getClientIP, checkRateLimit } from "@/lib/rate-limit"
import { pickBestOffer } from "@/lib/catalog-cache"
import { normalizeRegion } from "@/lib/regions"
import { clampPage, parsePageParam } from "@/lib/catalog-page"

export const GET = withLogging(async (request) => {
    // Rate limit: 60 requests/minute/IP
    const ip = getClientIP(request)
    const rateLimit = await checkRateLimit(`get-laptops:${ip}`, 60, 60)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded" },
        { status: 429, headers: { "Retry-After": "60" } }
      )
    }

    // Admin API key auth
    if (!verifyAdminApiKey(request)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const rawRegion = searchParams.get("region")
    const region = normalizeRegion(rawRegion)
    if (!rawRegion) {
      return NextResponse.json(
        { error: "Missing required query param: region" },
        { status: 400 }
      )
    }
    // Phase 3: unknown regions 400 — never silently fall back to another region.
    if (!region) {
      return NextResponse.json({ error: "Unsupported region" }, { status: 400 })
    }

    const requestedPage = parsePageParam(searchParams.get("page") ?? undefined)
    const rawPageSize = Number(searchParams.get("pageSize") ?? "20")
    const pageSize = Number.isInteger(rawPageSize)
      ? Math.min(100, Math.max(1, rawPageSize))
      : 20

    // Count first: a crafted ?page must never become a huge OFFSET.
    const total = await prisma.laptop.count()
    const page = clampPage(requestedPage, total, pageSize)

    const laptops = await prisma.laptop.findMany({
      include: {
        prices: {
          where: { region },
          select: {
            region: true,
            retailer: true,
            currency: true,
            price: true,
            url: true,
            affiliateUrl: true,
            inStock: true,
            validUntil: true,
          },
          orderBy: { price: "asc" },
        },
      },
      // id breaks createdAt ties for stable skip/take across pages.
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    })

    const enriched = laptops.map(l => {
      const { best, stale } = pickBestOffer(l.prices)
      return {
        ...l,
        price: best?.price ?? null,
        priceStale: stale,
        currency: best?.currency ?? "USD",
        region: best?.region ?? region,
      }
    })

    return NextResponse.json({ laptops: enriched, total, page, pageSize })
})
