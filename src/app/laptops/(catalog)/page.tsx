import type { Metadata } from "next"
import { CatalogView } from "@/components/catalog/catalog-view"
import { CATALOG_PAGE_SIZE, parsePageParam, clampPage } from "@/lib/catalog-page"
import { catalogPageMeta } from "@/lib/catalog-metadata"
import { getActiveCatalog, pickBestOffer, type CatalogEntry } from "@/lib/catalog-cache"
import { getRegionFromCookies } from "@/lib/region"
import { EMPTY_FILTERS, filterCatalog, type CatalogFilters } from "@/lib/catalog-filters"
import type { CatalogLaptop } from "@/lib/types"
export const dynamic = "force-dynamic"
type Params = Record<string, string | string[] | undefined>
function readFilters(params: Params): CatalogFilters { return { q: typeof params.q === "string" ? params.q.trim().slice(0, 200) : "", brand: typeof params.brand === "string" ? params.brand : "", os: typeof params.os === "string" ? params.os : "", max: typeof params.max === "string" ? params.max : "", purpose: typeof params.purpose === "string" ? params.purpose : "", sort: typeof params.sort === "string" ? params.sort : "featured", priced: params.priced === "true" } }
export async function generateMetadata({ searchParams }: { searchParams: Promise<Params> }): Promise<Metadata> {
  const params = await searchParams
  const filters = readFilters(params)
  const filtered = Object.entries(filters).some(([k, v]) => v !== EMPTY_FILTERS[k as keyof CatalogFilters])
  let total = 0
  try { total = (await getActiveCatalog("US")).length } catch { /* page renders recovery UI */ }
  const meta = catalogPageMeta(parsePageParam(params.page), total, filtered)
  return { title: meta.title, description: meta.description, alternates: { canonical: meta.canonical }, ...(meta.noindex ? { robots: { index: false, follow: true } } : {}) }
}
function toCardDto(l: CatalogEntry): CatalogLaptop {
  const { best, stale } = pickBestOffer(l.prices)
  return { id: l.id, slug: l.slug, brand: l.brand, model: l.model, variant: l.variant, os: l.os, cpuBrand: l.cpuBrand, cpuFamily: l.cpuFamily, cpuCores: l.cpuCores, gpuType: l.gpuType, gpuModel: l.gpuModel, ramAmount: l.ramAmount, storageAmount: l.storageAmount, storageType: l.storageType, displaySize: l.displaySize, displayResolution: l.displayResolution, displayRefreshRate: l.displayRefreshRate, weight: l.weight, batteryLife: l.batteryLife, imageUrl: l.imageUrl, reviewScore: l.reviewScore, isPopular: l.isPopular, price: best?.price ?? null, priceStale: stale, currency: best?.currency ?? "USD" }
}
export default async function LaptopsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams
  const filters = readFilters(params)
  const region = await getRegionFromCookies()
  const catalog = (await getActiveCatalog(region.code)).map(toCardDto)
  const matches = filterCatalog(catalog, filters)
  const page = clampPage(parsePageParam(params.page), matches.length, CATALOG_PAGE_SIZE)
  return <CatalogView key={JSON.stringify([filters, page, region.code])} initialLaptops={matches.slice((page - 1) * CATALOG_PAGE_SIZE, page * CATALOG_PAGE_SIZE)} initialRegion={region} initialQuery={filters.q} initialPage={page} total={matches.length} pageSize={CATALOG_PAGE_SIZE} filters={filters} brands={[...new Set(catalog.map(l => l.brand))].sort()} />
}
