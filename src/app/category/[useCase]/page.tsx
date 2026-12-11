import { attachResultImages } from "@/lib/results-presentation"
import { buildV3SharePath } from "@/lib/share"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { buttonVariants } from "@/components/ui/button"
import { MoreOptions } from "@/components/results/MoreOptions"
import { ResultsHero } from "@/components/results/ResultsHero"
import { Tradeoffs } from "@/components/results/Tradeoffs"
import { WhyAbove } from "@/components/results/WhyAbove"
import { WhyThisOne } from "@/components/results/WhyThisOne"
import { getActiveCatalog, toScorable } from "@/lib/catalog-cache"
import { getRegionFromCookies } from "@/lib/region"
import { runV3 } from "@/lib/recommend/v3/engine"
import { CATEGORY_LABELS, categoryProfile, isCategorySlug } from "@/lib/recommend/v3/categories"
import { breadcrumbList, itemList } from "@/lib/structured-data"
import { stringifyJsonLd } from "@/lib/jsonld"
import { siteUrl } from "@/lib/site-url"

const BASE_URL = siteUrl()

// Force dynamic: reads the region cookie for scoring and pricing.
export const dynamic = "force-dynamic"

type CategoryPageProps = { params: Promise<{ useCase: string }> }

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { useCase } = await params
  if (!isCategorySlug(useCase)) return { title: "Category not found" }
  const label = CATEGORY_LABELS[useCase]
  return {
    title: `Best ${label} Laptops - SpecWise`,
    description: `Top ${label.toLowerCase()} laptops ranked by our spec-matching engine. Compare specs and regional prices.`,
    alternates: { canonical: `/category/${useCase}` },
  }
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { useCase } = await params
  // Valid slugs are the category keys (e.g. "coding"); "developer" is not.
  if (!isCategorySlug(useCase)) notFound()

  const region = await getRegionFromCookies()
  const rawCatalog = await getActiveCatalog(region.code)
  const scorable = rawCatalog.map(l => toScorable(l, region.code))
  const profile = categoryProfile(useCase, region.code, region.currency)
  const ranked = runV3(scorable, profile)
  const dto = { ...ranked, items: attachResultImages(ranked.items, Object.fromEntries(rawCatalog.map(l => [l.id, l.imageUrl]))) }
  const personalizeHref = buildV3SharePath(profile)

  const label = CATEGORY_LABELS[useCase]
  const slugById = new Map(rawCatalog.map(l => [l.id, l.slug]))

  const breadcrumbJsonLd = breadcrumbList([
    { name: "Home", url: BASE_URL },
    {
      name: label,
      url: new URL(`/category/${useCase}`, BASE_URL).toString(),
    },
  ])
  // Engine order is preserved; this mirrors dto.items, it never re-ranks.
  const listJsonLd =
    dto.items.length > 0
      ? itemList(
          `Best ${label} laptops`,
          dto.items.map((item) => ({
            name: `${item.brand} ${item.model}`,
            // Canonical slug URLs; fall back to the encoded legacy id for
            // rows whose slug hasn't been backfilled.
            url: new URL(
              `/laptops/${slugById.get(item.laptopId) ?? encodeURIComponent(item.laptopId)}`,
              BASE_URL
            ).toString(),
          }))
        )
      : null

  return (
    <div className="mx-auto max-w-[88rem] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: stringifyJsonLd(breadcrumbJsonLd) }}
      />
      {listJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: stringifyJsonLd(listJsonLd) }}
        />
      )}

      <nav aria-label="Breadcrumb" className="mb-6 font-mono text-xs uppercase tracking-[0.14em] text-muted">
        <Link href="/" className="transition-colors hover:text-foreground">
          Home
        </Link>
        <span className="mx-2 text-text-tertiary">/</span>
        <span className="text-foreground">{label}</span>
      </nav>

      <header className="mb-9 rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-elev-1)] sm:p-10">
        <p className="kicker mb-3">Explore your possibilities</p>
        <h1 className="text-heading text-foreground">Made for {label.toLowerCase()}.</h1>
        <p className="lede mt-4">
          Catalog laptops ranked for {label.toLowerCase()} work by the same engine —
          a starting point you can personalize with your budget and priorities.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3"><Link href={personalizeHref} className={buttonVariants()}>Make this shortlist mine</Link><span className="text-sm text-muted">No budget limit in this preset · {region.label}</span></div>
      </header>

      {dto.items.length === 0 ? (
        <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card px-6 py-10 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
            No matches / 00
          </p>
          <h2 className="mt-3 font-serif text-3xl text-foreground">
            No laptops available for this category
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            No active laptops are available right now. Tell us what you need and we
            will rank the catalog around your answers.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link href={personalizeHref} className={buttonVariants()}>
              Personalize my matches
            </Link>
            <Link href="/laptops" className={buttonVariants({ variant: "outline" })}>
              Browse the catalog
            </Link>
          </div>
        </div>
      ) : (
        <>
          <ResultsHero item={dto.items[0]} rank={1} total={dto.items.length} />

          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 lg:col-span-7">
              <h2 className="mb-5 border-b border-border pb-3 font-serif text-2xl text-foreground">
                The reasoning
              </h2>
              <div className="space-y-6">
                <WhyThisOne item={dto.items[0]} />
                <Tradeoffs item={dto.items[0]} />
                <WhyAbove top={dto.items[0]} second={dto.items[1] ?? null} />
              </div>
            </div>
            <aside className="lg:col-span-5">
              <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
                  Make it personal
                </p>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  This list uses a preset {label.toLowerCase()} brief. Answer a few
                  questions to rank the catalog around your budget, must-haves and
                  the work you actually run.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href={personalizeHref} className={buttonVariants()}>
                    Personalize my matches
                  </Link>
                  <Link href="/laptops" className={buttonVariants({ variant: "outline" })}>
                    Browse all
                  </Link>
                </div>
              </div>
            </aside>
          </div>

          <div className="mt-8">
            <MoreOptions items={dto.items} />
          </div>
        </>
      )}
    </div>
  )
}
