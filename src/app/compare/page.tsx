import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getActiveCatalog, getLaptopById, pickBestOffer } from "@/lib/catalog-cache";
import { prisma } from "@/lib/prisma";
import { getRegionFromCookies } from "@/lib/region";
import { formatPrice } from "@/lib/utils";
import {
  addCompareId,
  compareHref,
  parseCompareIds,
} from "@/lib/compare-select";
import { visibleCompareRows } from "@/components/compare/compare-rows";
import {
  CompareTable,
  type CompareTableColumn,
  type RivalSuggestion,
} from "@/components/compare/compare-table";
import { ComparePersonalization } from "@/components/compare/compare-personalization";
import { ComparePicker } from "@/components/compare/compare-picker";
import { offerState } from "@/components/product/offer-state";
import { buttonVariants } from "@/components/ui/button";
import type { LaptopDetail, PriceEntry } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Compare Laptops - SpecWise",
  description:
    "Side-by-side comparison of laptops: specs, prices, and trade-offs.",
  // Query-driven tool page: keep it out of the index; canonical pair URLs
  // under /compare/[slugs] are the indexable comparison surface.
  robots: { index: false, follow: true },
};

/**
 * NOTE (Phase 7): the legacy `specwise-results` localStorage snapshot join is
 * INTENTIONALLY RETIRED. That key has no writer (reader-only since the v3
 * migration), so `?ids=` snapshot semantics always rendered empty for v3
 * users. Ids now resolve server-side via `getLaptopById`; misses are skipped
 * and listed honestly. Nothing breaks: absent ids render the empty state.
 */

function detailHrefOf(l: LaptopDetail): string {
  return `/laptops/${l.slug ?? encodeURIComponent(l.id)}`;
}

function priceFor(
  l: LaptopDetail,
  region: string,
): { label: string; stale: boolean; buyHref: string | null } {
  const regional = l.prices.filter((p: PriceEntry) => p.region === region);
  const { best, stale } = pickBestOffer(
    regional.map(p => ({
      price: p.price,
      inStock: p.inStock !== false,
      validUntil: p.validUntil ?? null,
    })),
  );
  if (!best) return { label: "Price unavailable", stale: false, buyHref: null };
  const row = regional.find(p => p.price === best.price && offerState(p) === "current")
    ?? regional.find(p => p.price === best.price);
  return {
    label: formatPrice(best.price, row?.currency ?? "USD"),
    stale,
    buyHref: row && offerState(row) === "current" && (l as LaptopDetail & { status?: string }).status !== "archived" ? row.affiliateUrl ?? row.url ?? null : null,
  };
}

function toColumn(l: LaptopDetail, region: string): CompareTableColumn {
  const offer = priceFor(l, region);
  return {
    id: l.id,
    brand: l.brand,
    model: l.model,
    variant: l.variant,
    imageUrl: l.imageUrl,
    detailHref: detailHrefOf(l),
    priceLabel: offer.label,
    priceStale: offer.stale,
    buyHref: offer.buyHref,
  };
}

/**
 * Same-gpu-first, closest-screen-size rival heuristic. Duplicated (~15 lines)
 * from the detail route's local `pickRivals`, which is not importable from
 * that route module — kept in sync by convention, not by import.
 */
function suggestRivals(
  current: Pick<LaptopDetail, "id" | "gpuType" | "displaySize">,
  rows: Array<{
    id: string;
    slug: string | null;
    brand: string;
    model: string;
    displaySize: number;
    gpuType: string;
  }>,
  ids: string[],
  limit = 3,
): RivalSuggestion[] {
  const sameGpu = (gpuType: string) =>
    gpuType.toLowerCase() === current.gpuType.toLowerCase();
  const rank = (
    row: { displaySize: number; gpuType: string },
  ) => (sameGpu(row.gpuType) ? 2 : 0) - Math.abs(row.displaySize - current.displaySize);
  return rows
    .filter(row => Boolean(row.slug) && row.id !== current.id)
    .sort((a, b) => rank(b) - rank(a) || a.model.localeCompare(b.model))
    .slice(0, limit)
    .map(row => ({
      id: row.id,
      label: `${row.brand} ${row.model}`,
      href: compareHref(addCompareId(ids, row.id)),
    }));
}

function Shell({
  title,
  sub,
  children,
}: {
  title: string;
  sub: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <Link
        href="/laptops"
        className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted hover:text-accent"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to catalog
      </Link>
      <header className="mb-8 border-b border-border pb-6">
        <p className="kicker mb-5">The hardware field guide / Side by side</p>
        <h1 className="text-[clamp(3rem,7vw,6rem)] leading-[1] tracking-[-0.05em] text-foreground">{title}</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">{sub}</p>
      </header>
      {children}
    </div>
  );
}

function CompareEmpty({
  index,
  title,
  body,
  children,
}: {
  index: string;
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-xl overflow-hidden rounded-[10px] border border-border bg-card">
      <div className="border-b border-border px-6 py-3">
        <p className="text-sm font-medium text-accent">{index}</p>
      </div>
      <div className="px-6 py-8">
        <h2 className="text-2xl text-foreground">{title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">{body}</p>
        <div className="mt-6 flex flex-wrap gap-2">{children}</div>
      </div>
    </div>
  );
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const rawIds = sp.ids;
  const ids = parseCompareIds(
    Array.isArray(rawIds) ? rawIds.join(",") : (rawIds ?? null),
  );
  const region = await getRegionFromCookies();

  if (ids.length === 0) {
    return (
      <Shell
        title="Compare laptops"
        sub="Side-by-side specs and regional prices for up to three laptops."
      >
        <ComparePicker ids={[]} region={region.code} />
        <CompareEmpty
          index="No units selected / 00"
          title="A clearer choice starts here"
          body="Search above to compare up to three laptops. Or take the quiz for a shortlist around your work and budget."
        >
          <Link href="/quiz" className={buttonVariants()}>
            Start the match
          </Link>
          <Link href="/laptops" className={buttonVariants({ variant: "outline" })}>
            Browse the catalog
          </Link>
        </CompareEmpty>
      </Shell>
    );
  }

  // Per-id resolution: misses are skipped (listed honestly below). A total
  // catalog failure (e.g. DB unreachable) throws for every id → honest error
  // state instead of an empty table.
  let catalogDown = false;
  const laptops: LaptopDetail[] = [];
  const missingIds: string[] = [];
  try {
    for (const id of ids) {
      const found = await getLaptopById(id).catch(() => null);
      if (found) laptops.push(found as LaptopDetail);
      else missingIds.push(id);
    }
  } catch {
    catalogDown = true;
  }

  // Total miss may mask a full catalog outage (per-id .catch swallows DB
  // errors). One uncached probe distinguishes outage from truly unlisted ids.
  if (!catalogDown && laptops.length === 0 && missingIds.length === ids.length && ids.length > 0) {
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      catalogDown = true;
    }
  }

  if (catalogDown) {
    return (
      <Shell
        title="Compare laptops"
        sub="Side-by-side specs and regional prices for up to three laptops."
      >
        <CompareEmpty
          index="Catalog unavailable / 00"
          title="The catalog is offline"
          body="We could not load laptop details. Please try again in a moment."
        >
          <Link href="/laptops" className={buttonVariants({ variant: "outline" })}>
            Browse the catalog
          </Link>
        </CompareEmpty>
      </Shell>
    );
  }

  if (laptops.length === 0) {
    return (
      <Shell
        title="Compare laptops"
        sub="Side-by-side specs and regional prices for up to three laptops."
      >
        <CompareEmpty
          index="Not listed / 00"
          title="These laptops are not listed"
          body={`Not listed: ${missingIds.join(", ")}`}
        >
          <Link href="/results" className={buttonVariants()}>
            Back to results
          </Link>
          <Link href="/laptops" className={buttonVariants({ variant: "outline" })}>
            Browse the catalog
          </Link>
        </CompareEmpty>
      </Shell>
    );
  }

  const { rows, hiddenCount } = visibleCompareRows(laptops);
  const columns = laptops.map(l => toColumn(l, region.code));
  const resolvedIds = laptops.map(l => l.id);

  let suggestions: RivalSuggestion[] = [];
  if (laptops.length === 1) {
    const [only] = laptops;
    const catalog = await getActiveCatalog(region.code).catch(() => []);
    suggestions = suggestRivals(
      only,
      catalog.map(c => ({
        id: c.id,
        slug: c.slug,
        brand: c.brand,
        model: c.model,
        displaySize: c.displaySize,
        gpuType: c.gpuType,
      })),
      resolvedIds,
    );
  }

  return (
    <Shell
      title="Compare laptops"
      sub={`${laptops.length} laptop${laptops.length === 1 ? "" : "s"} · prices for ${region.label}`}
    >
      <ComparePicker ids={resolvedIds} region={region.code} />
      <ComparePersonalization ids={resolvedIds} />
      <CompareTable
        columns={columns}
        rows={rows}
        hiddenCount={hiddenCount}
        ids={resolvedIds}
        allowRemove
        suggestions={suggestions}
      />
      {missingIds.length > 0 && (
        <p className="mt-3 text-xs text-muted">Not listed: {missingIds.join(", ")}</p>
      )}
      <p className="mt-6 text-xs text-muted">
        Prices shown for {region.label}. Run the{" "}
        <Link href="/quiz" className="text-accent transition hover:underline">
          match
        </Link>{" "}
        to see which of these fits your workload.
      </p>
    </Shell>
  );
}
