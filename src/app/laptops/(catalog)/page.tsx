import type { Metadata } from "next"
import { CatalogView } from "@/components/catalog/catalog-view"
import { CATALOG_PAGE_SIZE, parsePageParam } from "@/lib/catalog-page"
import { catalogPageMeta } from "@/lib/catalog-metadata"
import { getCatalogCount, getCatalogPage, type CatalogEntry } from "@/lib/catalog-cache"
import { getRegionFromCookies } from "@/lib/region"
import type { CatalogLaptop } from "@/lib/types"

// Force dynamic: the page reads the region cookie on every request so
// switching regions in the header instantly updates the catalog grid.
export const dynamic = "force-dynamic"

type LaptopsSearchParams = { q?: string | string[]; page?: string | string[] }

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<LaptopsSearchParams>
}): Promise<Metadata> {
  const { q, page: rawPage } = await searchParams
  const requestedPage = parsePageParam(rawPage)
  const hasQuery = typeof q === "string" && q.trim().length > 0

  // Count is cached under the catalog tag. If the DB is down, fall back to an
  // empty-catalog canonical; the page body will surface the real failure.
  let total = 0
  try {
    total = await getCatalogCount()
  } catch {
    // Keep metadata from becoming a second 500 surface.
  }
  const meta = catalogPageMeta(requestedPage, total, hasQuery)

  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: meta.canonical },
    ...(meta.noindex ? { robots: { index: false, follow: true } } : {}),
  }
}

function toCardDto(l: CatalogEntry): CatalogLaptop {
  const best = l.prices[0]
  return {
    id: l.id,
    slug: l.slug,
    brand: l.brand,
    model: l.model,
    variant: l.variant,
    os: l.os,
    cpuBrand: l.cpuBrand,
    cpuFamily: l.cpuFamily,
    cpuCores: l.cpuCores,
    gpuType: l.gpuType,
    gpuModel: l.gpuModel,
    ramAmount: l.ramAmount,
    storageAmount: l.storageAmount,
    storageType: l.storageType,
    displaySize: l.displaySize,
    displayResolution: l.displayResolution,
    displayRefreshRate: l.displayRefreshRate,
    weight: l.weight,
    batteryLife: l.batteryLife,
    imageUrl: l.imageUrl,
    reviewScore: l.reviewScore,
    isPopular: l.isPopular,
    price: best?.price ?? null,
    currency: best?.currency ?? "USD",
  }
}

export default async function LaptopsPage({
  searchParams,
}: {
  searchParams: Promise<LaptopsSearchParams>
}) {
  const { q, page: rawPage } = await searchParams
  const initialQuery = typeof q === "string" ? q : ""
  const region = await getRegionFromCookies()

  const { items, total, page } = await getCatalogPage(
    region.code,
    parsePageParam(rawPage),
    CATALOG_PAGE_SIZE
  )

  return (
    <CatalogView
      // Remount only when the URL query changes, so a region switch keeps a
      // typed search while still receiving fresh server rows and prices.
      key={initialQuery}
      initialLaptops={items.map(toCardDto)}
      initialRegion={region}
      initialQuery={initialQuery}
      initialPage={page}
      total={total}
      pageSize={CATALOG_PAGE_SIZE}
    />
  )
}
