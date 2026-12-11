import type { Metadata } from "next"
import Link from "next/link"
import { cookies } from "next/headers"
import { notFound, permanentRedirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { buildAffiliateUrl } from "@/lib/affiliate"
import { stringifyJsonLd } from "@/lib/jsonld"
import { breadcrumbList } from "@/lib/structured-data"
import { siteUrl } from "@/lib/site-url"
import { DetailGallery } from "@/components/ui/detail-gallery"
import { isAllowedProductImageUrl } from "@/lib/product-image"
import {
  DetailPriceLine,
  DetailPricingTable,
  type DetailPriceRow,
} from "@/components/product/detail-pricing"
import { getLaptopById, getLaptopBySlug } from "@/lib/catalog-cache"
import { canonicalComparisonPath } from "@/lib/compare-pairs"
import { compareHref } from "@/lib/compare-select"
import { normalizeRegion } from "@/lib/regions"
import { REGION_COOKIE } from "@/proxy"
import { ExplorerWrapper } from "@/components/laptop/explorer-wrapper"
import { DetailMatchStrip } from "@/components/compare/detail-match-strip"
import { buttonVariants } from "@/components/ui/button"
import { offerAvailability } from "@/components/product/offer-state"
import { cleanModelName, friendlyConfiguration, friendlyUseCase } from "@/lib/laptop-display"
import type { LaptopDetail, PriceEntry } from "@/lib/types"

const BASE_URL = siteUrl()

export const dynamicParams = true

// Force dynamic: the page passes all region prices to the client, which
// filters by the region cookie client-side. Making this dynamic ensures
// fresh server-rendered metadata and JSON-LD on every request.
export const dynamic = "force-dynamic"

// Phase 2a: a URL segment may be a slug OR a legacy id (contains spaces, possibly
// %20-encoded). Next.js passes the raw (still percent-encoded) segment, so decode
// once, then look up by slug first and by legacy id second.
async function resolveLaptop(rawSegment: string) {
  const id = decodeURIComponent(rawSegment)
  const bySlug = await getLaptopBySlug(id)
  if (bySlug) return { laptop: bySlug, matchedLegacyId: false }
  const byId = await getLaptopById(id)
  return { laptop: byId, matchedLegacyId: true }
}

/**
 * Phase 3: old slug -> current slug URL path, or null. Single hop straight
 * to the laptop's CURRENT slug, so stale chains can never cycle.
 */
async function findSlugRedirectTarget(rawId: string): Promise<string | null> {
  const redirect = await prisma.slugRedirect.findUnique({
    where: { from: decodeURIComponent(rawId) },
    include: { laptop: { select: { slug: true, id: true } } },
  })
  if (!redirect) return null
  return `/laptops/${redirect.laptop.slug ?? redirect.laptop.id}`
}

function specSummary(laptop: LaptopDetail): string {
  const parts = [
    laptop.displaySize ? `${laptop.displaySize}" display` : null,
    laptop.displayResolution,
    laptop.cpuFamily ? `${laptop.cpuBrand} ${laptop.cpuFamily}` : null,
    laptop.ramAmount ? `${laptop.ramAmount} GB RAM` : null,
    laptop.storageAmount ? `${laptop.storageAmount} GB ${laptop.storageType}` : null,
  ]
  return parts.filter(Boolean).join(", ")
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id: rawId } = await params
  // Redirects fire here (pre-stream) so stale URLs answer with a real HTTP
  // 308. Redirects thrown from the page body degrade to 200 + client-side
  // navigation once loading.tsx has streamed (verified 2026-09-22); the body
  // keeps the same checks as fallback.
  const { laptop, matchedLegacyId } = await resolveLaptop(rawId)
  if (!laptop) {
    const target = await findSlugRedirectTarget(rawId)
    if (target) permanentRedirect(target)
    return { title: "Laptop not found" }
  }
  if (matchedLegacyId && laptop.slug) permanentRedirect(`/laptops/${laptop.slug}`)

  const title = `${laptop.brand} ${laptop.model}${laptop.variant ? ` (${laptop.variant})` : ""}`

  return {
    title: `${title} — SpecWise`,
    description: `${title} specs, regional price estimate and a confidence-scored match.`,
    alternates: { canonical: `/laptops/${laptop.slug ?? laptop.id}` },
  }
}

interface ProductJsonLd {
  "@context": string
  "@type": "Product"
  name: string
  sku: string
  brand: { "@type": "Brand"; name: string }
  description: string
  url: string
  image?: string
  offers?: {
    "@type": "Offer"
    priceCurrency: string
    price: number
    availability: string
    priceValidUntil?: string
  }
}

/** Phase 3: an offer counts as current when in stock and unexpired. */
function isCurrentOffer(
  p: Pick<PriceEntry, "inStock" | "validUntil">,
  now: number
): boolean {
  if (p.inStock === false) return false
  if (p.validUntil == null) return true
  return new Date(p.validUntil).getTime() > now
}

// Phase 3, region-consistent: JSON-LD is built from the SAME region-filtered
// rows the visible UI prices (DetailPricingTable filters by cookie region
// client-side). Never lowest-across-regions, never hardcoded availability.
function buildProductJsonLd(laptop: LaptopDetail, region: string): ProductJsonLd {
  const now = Date.now()
  const regional = laptop.prices.filter(p => p.region === region)
  const current = regional.filter(p => isCurrentOffer(p, now))
  // Prefer the cheapest current offer; fall back to the cheapest regional row
  // with explicit (possibly out-of-stock) availability. No regional rows at
  // all: omit offers rather than borrowing another region's price.
  const pick =
    (current.length > 0 ? current : regional)
      .reduce<PriceEntry | null>(
        (min, p) => (min === null || p.price < min.price ? p : min),
        null
      )
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${laptop.brand} ${laptop.model}${laptop.variant ? ` (${laptop.variant})` : ""}`,
    sku: laptop.id,
    brand: { "@type": "Brand", name: laptop.brand },
    description: `Specs: ${specSummary(laptop)}.`,
    // Phase 2a: canonical URL uses the slug (no encoding needed); fall back to
    // the encoded legacy id only if the slug was never backfilled.
    url: new URL(`/laptops/${laptop.slug ?? encodeURIComponent(laptop.id)}`, BASE_URL).toString(),
    ...(isAllowedProductImageUrl(laptop.imageUrl) ? { image: laptop.imageUrl } : {}),
    ...(pick && (laptop as LaptopDetail & { status?: string }).status !== "archived" && offerAvailability(pick, now)
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: pick.currency,
            price: pick.price,
            availability: offerAvailability(pick, now)!,
            ...(pick.validUntil
              ? { priceValidUntil: new Date(pick.validUntil).toISOString().slice(0, 10) }
              : {}),
          },
        }
      : {}),
  }
}

interface RivalRow {
  id: string
  slug: string | null
  brand: string
  model: string
  displaySize: number
  gpuType: string
}

/**
 * Internal-linking hierarchy: the most similar active laptops (same graphics
 * class first, then closest screen size). Returns rows that have a slug, so
 * every link maps to a canonical /compare/<a>-vs-<b> route.
 */
function pickRivals(
  current: LaptopDetail,
  rows: RivalRow[],
  limit = 3
): Array<RivalRow & { slug: string }> {
  const sameGpu = (gpuType: string) => gpuType.toLowerCase() === current.gpuType.toLowerCase()
  const rank = (row: RivalRow) =>
    (sameGpu(row.gpuType) ? 2 : 0) - Math.abs(row.displaySize - current.displaySize)
  return rows
    .filter((row): row is RivalRow & { slug: string } => Boolean(row.slug) && row.id !== current.id)
    .sort((a, b) => rank(b) - rank(a) || a.model.localeCompare(b.model))
    .slice(0, limit)
}

function SpecRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border py-2.5 text-sm last:border-b-0">
      <span className="shrink-0 text-sm text-muted">{label}</span>
      <span className="text-right text-sm text-foreground">{children}</span>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const index = ["Overview", "Processor", "Graphics", "Memory & Storage", "Display", "Ports & Connectivity", "Physical", "Battery"].indexOf(title) + 1
  return (
    <section className="border-t border-border pt-5">
      <h2 className="mb-5 flex items-baseline gap-4 text-lg font-semibold text-foreground">
        <span aria-hidden="true" className="font-display text-3xl italic font-normal text-accent">{String(index).padStart(2, "0")}</span>{title}
      </h2>
      <div>{children}</div>
    </section>
  )
}

export default async function LaptopDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id: rawId } = await params
  const { laptop: raw, matchedLegacyId } = await resolveLaptop(rawId)
  if (!raw) {
    // Fallback duplicate of the metadata redirect (see above).
    const target = await findSlugRedirectTarget(rawId)
    if (target) permanentRedirect(target)
    notFound()
  }
  // Legacy-id hit with a slug available: 308-permanent redirect to the new URL
  // identity so search engines converge on one canonical URL (permanentRedirect
  // serves HTTP 308 in Server Components).
  if (matchedLegacyId && raw.slug) permanentRedirect(`/laptops/${raw.slug}`)
  const laptop: LaptopDetail = raw
  const available = (raw as LaptopDetail & { status?: string }).status !== "archived"
  // Phase 3: the request region drives JSON-LD so structured data prices the
  // same region the visible UI prices (DetailPricingTable filters by cookie).
  const cookieStore = await cookies()
  const region = normalizeRegion(cookieStore.get(REGION_COOKIE)?.value) ?? "US"

  // Phase 2c: resolve each retailer row's purchase href server-side. Retailer
  // master data is fetched once per render (6 rows, cheap); the href chain is
  // affiliateUrl → per-retailer quirk → linkTemplate → url (all templates are
  // NULL today, so rows without url/affiliateUrl resolve to null → no link,
  // exactly as before). BuyButton renders nothing for null hrefs.
  const retailerRefs = new Map<string, { code: string; linkTemplate: string | null }>()
  const buyHrefs = new Map<string, string>()
  if (laptop.prices.length > 0) {
    const retailers = await prisma.retailer.findMany({
      select: { code: true, name: true, linkTemplate: true },
    })
    for (const r of retailers) {
      retailerRefs.set(r.name, r)
      retailerRefs.set(r.code, r)
    }
    for (const p of laptop.prices) {
      const ref = retailerRefs.get(p.retailer)
      const href = buildAffiliateUrl({
        affiliateUrl: p.affiliateUrl,
        linkTemplate: ref?.linkTemplate ?? null,
        url: p.url,
        retailer: ref?.code ?? null,
        vars: { model: laptop.model },
      })
      if (href) buyHrefs.set(`${p.retailer}-${p.region}`, href)
    }
  }

  // Region-aware pricing rows: the client DetailPricing components filter
  // these by the visitor's region (cookie) and format every price in that
  // region's currency — never a mix (Phase: region/currency consistency).
  const priceRows: DetailPriceRow[] = laptop.prices.map(p => ({
    retailer: p.retailer,
    region: p.region,
    currency: p.currency,
    price: p.price,
    url: p.url,
    affiliateUrl: p.affiliateUrl,
    href: buyHrefs.get(`${p.retailer}-${p.region}`) ?? null,
    inStock: p.inStock,
    validUntil: p.validUntil == null ? null : new Date(p.validUntil).toISOString(),
  }))

  // Internal linking for the programmatic comparison routes: pick similar
  // active laptops and link to their canonical /compare/<a>-vs-<b> pages.
  const currentSlug = laptop.slug
  const rivalRows = currentSlug
    ? await prisma.laptop.findMany({
        where: { status: "active", id: { not: laptop.id } },
        select: { id: true, slug: true, brand: true, model: true, displaySize: true, gpuType: true },
        take: 60,
      })
    : []
  const comparisonLinks = currentSlug
    ? pickRivals(laptop, rivalRows).map(r => ({
        id: r.id,
        href: canonicalComparisonPath(currentSlug, r.slug),
        label: `${r.brand} ${r.model}`,
      }))
    : []

  const displayName = cleanModelName(laptop.model)
  const useCase = friendlyUseCase(laptop)
  const configuration = friendlyConfiguration(laptop)

  // Key evidence — factual catalog values for the decision hierarchy (never
  // scored claims). Unknown specs stay "Not listed".
  const keyEvidence: Array<[string, string]> = [
    ["Processor", `${laptop.cpuBrand} ${laptop.cpuFamily}`],
    [
      "Graphics",
      laptop.gpuType.toLowerCase() === "integrated"
        ? "Integrated"
        : (laptop.gpuModel ?? "Dedicated graphics"),
    ],
    ["Memory", `${laptop.ramAmount} GB${laptop.ramType ? ` ${laptop.ramType}` : ""}`],
    [
      "Display",
      `${laptop.displaySize}"${laptop.displayResolution ? ` ${laptop.displayResolution}` : ""}`,
    ],
  ]

  const breadcrumbJsonLd = breadcrumbList([
    { name: "Home", url: BASE_URL },
    { name: "Laptops", url: new URL("/laptops", BASE_URL).toString() },
    {
      name: `${laptop.brand} ${laptop.model}`,
      url: new URL(`/laptops/${laptop.slug ?? encodeURIComponent(laptop.id)}`, BASE_URL).toString(),
    },
  ])

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: stringifyJsonLd(buildProductJsonLd(laptop, region)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: stringifyJsonLd(breadcrumbJsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="mb-6 text-xs uppercase tracking-[0.12em] text-muted">
        <Link href="/" className="transition-colors hover:text-foreground">
          Home
        </Link>
        <span className="mx-2 text-text-tertiary">/</span>
        <Link href="/laptops" className="transition-colors hover:text-foreground">
          Catalog
        </Link>
        <span className="mx-2 text-text-tertiary">/</span>
        <span className="text-foreground">{laptop.model}</span>
      </nav>

      {/* Dossier header */}
      <header className="mb-10 border-b border-border pb-10">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="kicker mb-3">
              The hardware field guide / {laptop.brand}
            </p>
            <h1 className="text-[clamp(3rem,6vw,5.5rem)] leading-[1] tracking-[-0.05em] text-foreground">
              {displayName}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
              {useCase}
              {configuration ? ` · ${configuration}` : ""}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="border border-border px-2 py-1 text-xs uppercase tracking-[0.12em] text-muted">
                {laptop.os}
              </span>
              {laptop.isPopular && (
                <span className="border border-accent/40 px-2 py-1 text-xs uppercase tracking-[0.12em] text-accent">
                  Popular
                </span>
              )}
              {laptop.reviewScore != null && (
                <span className="border border-border px-2 py-1 text-xs uppercase tracking-[0.12em] text-muted">
                  Review {laptop.reviewScore.toFixed(1)}
                </span>
              )}
              {laptop.isRefurbished && (
                <span className="border border-accent-warning/40 px-2 py-1 text-xs uppercase tracking-[0.12em] text-accent-warning">
                  Refurbished
                </span>
              )}
            </div>
          </div>
          <div className="lg:col-span-4">
            <DetailPriceLine rows={priceRows} initialRegion={region} available={available} />
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={compareHref([laptop.id])} className={buttonVariants({ variant: "outline" })}>
                Compare this laptop
              </Link>
              <Link href="/quiz" className={buttonVariants({ variant: "ghost" })}>
                Match my work
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Stored match context — renders only when bound results match this laptop */}
      {!available && <div role="status" className="mb-8 rounded-[8px] border border-accent-warning/30 bg-card p-6"><h2 className="text-lg font-semibold">This laptop has left the active catalog</h2><p className="mt-2 text-sm leading-relaxed text-muted">The specifications are kept for reference. Browse current laptops for available alternatives.</p><Link href="/laptops" className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">Explore current laptops →</Link></div>}
      <DetailMatchStrip laptopId={laptop.id} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {/* Image — LCP element, so mark priority (never lazy) */}
          <DetailGallery
            images={laptop.imageUrl ? [{ src: laptop.imageUrl }] : []}
            brand={laptop.brand}
            model={laptop.model}
            priority
            sizes="(min-width: 1024px) 720px, 92vw"
          />
        </div>

        <aside className="space-y-6 lg:col-span-4">
          {/* Key evidence — factual catalog values, never scored claims */}
          <section aria-labelledby="at-a-glance">
            <h2
              id="at-a-glance"
              className="mb-4 text-xl font-semibold"
            >
              The essentials
            </h2>
            <dl className="grid gap-px overflow-hidden rounded-[8px] border border-border bg-border">
              {keyEvidence.map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-4 bg-card px-4 py-3">
                  <dt className="shrink-0 text-sm text-muted">
                    {label}
                  </dt>
                  <dd className="text-right text-sm font-medium text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Hardware Explorer — opt-in client island */}
          <ExplorerWrapper laptop={laptop} />
        </aside>
      </div>

      {/* Spec sections grid */}
      <div className="mb-7 mt-16 flex flex-wrap items-baseline justify-between gap-4 border-b border-border pb-5 sm:mt-24"><h2 className="text-3xl tracking-tight sm:text-4xl">The complete <span className="font-display italic font-normal">specification.</span></h2><span className="text-xs uppercase tracking-[0.12em] text-muted">Reference / 01–08</span></div>
      <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {/* Overview */}
        <Section title="Overview">
          <SpecRow label="Brand">{laptop.brand}</SpecRow>
          <SpecRow label="Model">{laptop.model}</SpecRow>
          <SpecRow label="OS">{laptop.os}</SpecRow>
          {laptop.notes && <SpecRow label="Notes">{laptop.notes}</SpecRow>}
        </Section>

        {/* Processor */}
        <Section title="Processor">
          <SpecRow label="Brand">{laptop.cpuBrand}</SpecRow>
          <SpecRow label="Family">{laptop.cpuFamily}</SpecRow>
          {laptop.cpuGeneration && <SpecRow label="Generation">{laptop.cpuGeneration}</SpecRow>}
          {laptop.cpuCores != null && <SpecRow label="Cores">{laptop.cpuCores}</SpecRow>}
          {laptop.cpuBenchmark != null && <SpecRow label="Benchmark">{laptop.cpuBenchmark.toLocaleString()}</SpecRow>}
        </Section>

        {/* Graphics */}
        <Section title="Graphics">
          <SpecRow label="Type">{laptop.gpuType}</SpecRow>
          {laptop.gpuModel && <SpecRow label="Model">{laptop.gpuModel}</SpecRow>}
          {laptop.gpuVRAM != null && <SpecRow label="VRAM">{laptop.gpuVRAM} GB</SpecRow>}
        </Section>

        {/* Memory & Storage */}
        <Section title="Memory & Storage">
          <SpecRow label="RAM">{laptop.ramAmount} GB{laptop.ramType ? ` ${laptop.ramType}` : ""}</SpecRow>
          <SpecRow label="Upgradeable">{laptop.ramUpgradeable ? "Yes" : "No"}</SpecRow>
          <SpecRow label="Storage">{laptop.storageAmount} GB {laptop.storageType}</SpecRow>
          <SpecRow label="Expandable">{laptop.storageExpandable ? "Yes" : "No"}</SpecRow>
        </Section>

        {/* Display */}
        <Section title="Display">
          <SpecRow label="Size">{laptop.displaySize}{'"'}</SpecRow>
          {laptop.displayResolution && <SpecRow label="Resolution">{laptop.displayResolution}</SpecRow>}
          <SpecRow label="Refresh Rate">{laptop.displayRefreshRate} Hz</SpecRow>
          {laptop.displayPanelType && <SpecRow label="Panel Type">{laptop.displayPanelType}</SpecRow>}
          {laptop.displayBrightness != null && <SpecRow label="Brightness">{laptop.displayBrightness} nits</SpecRow>}
          {laptop.displayColorGamut && <SpecRow label="Color Gamut">{laptop.displayColorGamut}</SpecRow>}
          <SpecRow label="Touch">{laptop.displayTouch || laptop.isTouchscreen ? "Yes" : "No"}</SpecRow>
        </Section>

        {/* Ports & Connectivity */}
        <Section title="Ports & Connectivity">
          {laptop.ports.length > 0 && (
            <SpecRow label="Ports">{laptop.ports.join(", ")}</SpecRow>
          )}
          {laptop.wireless && <SpecRow label="Wireless">{laptop.wireless}</SpecRow>}
        </Section>

        {/* Physical */}
        <Section title="Physical">
          {laptop.weight != null && <SpecRow label="Weight">{laptop.weight} kg</SpecRow>}
          {laptop.buildMaterial && <SpecRow label="Material">{laptop.buildMaterial}</SpecRow>}
          {laptop.webcamQuality && <SpecRow label="Webcam">{laptop.webcamQuality}</SpecRow>}
          <SpecRow label="Keyboard Backlit">{laptop.keyboardBacklit ? "Yes" : "No"}</SpecRow>
          {laptop.securityFeatures.length > 0 && (
            <SpecRow label="Security">{laptop.securityFeatures.join(", ")}</SpecRow>
          )}
        </Section>

        {/* Battery */}
        <Section title="Battery">
          {laptop.batteryCapacity != null && <SpecRow label="Capacity">{laptop.batteryCapacity} Wh</SpecRow>}
          {laptop.batteryLife != null && <SpecRow label="Battery Life">{laptop.batteryLife} hours</SpecRow>}
        </Section>
      </div>

      {/* Pricing by retailer — scoped to the visitor's selected region */}
      <DetailPricingTable rows={priceRows} initialRegion={region} available={available} />

      {/* Internal linking into the programmatic comparison routes */}
        {comparisonLinks.length > 0 && (
        <section
          aria-labelledby="compare-similar-devices"
          className="mt-8 border border-border bg-card"
        >
          <div className="flex items-baseline justify-between gap-3 border-b border-border px-5 py-3">
            <h2
              id="compare-similar-devices"
              className="text-xs uppercase tracking-[0.12em] text-muted"
            >
              Compare with similar devices
            </h2>
            <span className="text-xs text-text-tertiary">Head to head</span>
          </div>
          <ul className="divide-y divide-border">
            {comparisonLinks.map(r => (
              <li key={r.id}>
                <Link
                  href={r.href}
                  className="flex min-h-11 items-center gap-3 px-5 py-3 text-sm text-foreground transition-colors hover:bg-card-hover hover:text-accent"
                >
                  <span className="text-xs text-text-tertiary">vs</span>
                  {r.label}
                  <span className="ml-auto font-mono text-xs text-text-tertiary">↗</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
