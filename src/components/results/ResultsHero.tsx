"use client"

import Link from "next/link"
import { ArrowUpRight, Check } from "lucide-react"
import { ProductImage } from "@/components/ui/product-image"
import { buttonVariants } from "@/components/ui/button"
import type { RankedItemDTO } from "@/lib/recommend/v3/types"
import { cleanModelName, friendlyConfigurationFromSpecs } from "@/lib/laptop-display"
import { budgetFitLine, budgetStatus, detailHref, dimLabel, formatPriceShort, resultImageSrc, tierLabel, verdictFor } from "@/lib/results-presentation"
import type { BudgetRange } from "@/lib/results-presentation"
import { compareHref } from "@/lib/compare-select"
import { ScoreBars } from "./ScoreBars"
import { Tradeoffs } from "./Tradeoffs"

interface ResultsHeroProps { item: RankedItemDTO; rank: number; total: number; budget?: BudgetRange | null }

/** The engine's first pick; evidence stays verbatim and details are optional. */
export function ResultsHero({ item, rank, total, budget }: ResultsHeroProps) {
  const price = formatPriceShort(item.price, item.currency)
  const status = budgetStatus(item.price, budget)
  const budgetText = budgetFitLine(status, item.currency)
  const configuration = friendlyConfigurationFromSpecs(item.specs)
  const missed = item.missedPreferred[0]
  const tradeoff = missed ? `You wanted ${missed.required}. This laptop has ${missed.actual}.` : item.compromises[0] ? dimLabel(item.compromises[0]) : null
  return (
    <section aria-labelledby="best-match-heading" className="border-t-2 border-foreground">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4">
        <p className="text-sm font-semibold text-accent">Best match · #{rank} of {total}</p>
        <span className="text-sm text-muted">{tierLabel(item.confidence)} confidence</span>
      </div>
      <div className="grid gap-8 py-8 sm:py-10 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
        <div className="relative flex min-h-72 items-center justify-center bg-card p-8 sm:min-h-[27rem]">
          <span aria-hidden="true" className="absolute left-5 top-5 font-display text-5xl italic leading-none text-accent">{String(rank).padStart(2, "0")}</span>
          <ProductImage src={resultImageSrc(item)} alt={item.brand + " " + item.model} width={420} height={280} sizes="(min-width: 1024px) 420px, 85vw" priority className="max-h-72 w-full object-contain" />
          <span className="absolute bottom-5 left-5 text-xs uppercase tracking-[0.14em] text-muted">The first consideration</span>
        </div>
        <div className="min-w-0 self-center">
          <p className="mb-3 text-xs uppercase tracking-[0.14em] text-muted">{item.brand} / Recommended configuration</p>
          <h2 id="best-match-heading" className="text-4xl font-semibold leading-tight tracking-tight text-foreground sm:text-5xl">{item.brand} {cleanModelName(item.model)}</h2>
          {configuration && <p className="mt-3 text-sm leading-relaxed text-muted">{configuration}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-3xl font-semibold tracking-tight text-foreground">{price ?? "Price unavailable"}</span>
            {budgetText && <span className={"border-l border-border pl-4 text-sm " + (status.kind === "over" ? "text-accent-danger" : "text-accent")}>{budgetText}</span>}
          </div>
          {item.priceStale && price && <p className="mt-2 text-sm text-accent-warning">Price may be outdated. Confirm before buying.</p>}
          <p className="mt-5 text-base leading-relaxed text-muted">{verdictFor(item)}</p>
          {item.strengths.length > 0 && <ul className="mt-5 space-y-3">{item.strengths.slice(0, 2).map((s, i) => <li key={i} className="flex items-start gap-3 text-sm leading-relaxed"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" /><span>{s.evidence}</span></li>)}</ul>}
          {tradeoff && <p className="mt-5 border-t border-border pt-4 text-sm leading-relaxed text-muted"><span className="font-semibold text-foreground">The trade-off: </span>{tradeoff}</p>}
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={detailHref(item)} className={buttonVariants({ size: "lg" })}>Explore this laptop <ArrowUpRight className="size-4" aria-hidden="true" /></Link>
            <Link href={compareHref([item.laptopId])} className={buttonVariants({ variant: "outline", size: "lg" })}>Compare</Link>
          </div>
        </div>
      </div>
      <details className="border-t border-border">
        <summary className="cursor-pointer py-5 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Match breakdown &amp; trade-offs · {item.scores.overall}/100 overall</summary>
        <div className="grid gap-8 border-t border-border py-6 md:grid-cols-2"><ScoreBars w={item.scores.W} c={item.scores.C} v={item.scores.V} /><Tradeoffs item={item} /></div>
      </details>
    </section>
  )
}
