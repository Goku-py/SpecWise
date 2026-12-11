"use client"

import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import type { RankedItemDTO } from "@/lib/recommend/v3/types"
import { ProductImage } from "@/components/ui/product-image"
import { buttonVariants } from "@/components/ui/button"
import { cleanModelName, friendlyConfigurationFromSpecs } from "@/lib/laptop-display"
import { budgetFitLine, budgetStatus, detailHref, dimLabel, formatPriceShort, resultImageSrc } from "@/lib/results-presentation"
import type { BudgetRange } from "@/lib/results-presentation"

export function OptionCard({ item, rank, budget }: { item: RankedItemDTO; rank: number; budget?: BudgetRange | null }) {
  const price = formatPriceShort(item.price, item.currency)
  const status = budgetStatus(item.price, budget)
  const budgetText = budgetFitLine(status, item.currency, true)
  const configuration = friendlyConfigurationFromSpecs(item.specs)
  const strength = item.strengths?.[0]?.evidence
  const compromise = item.missedPreferred?.[0]
  const tradeoff = compromise ? "You wanted " + compromise.required + ". This laptop has " + compromise.actual + "." : item.compromises?.[0] ? dimLabel(item.compromises[0]) : null
  return (
    <article className="group flex h-full flex-col border-t border-border pt-5">
      <div className="mb-5 flex items-baseline justify-between gap-3"><span className="font-display text-4xl italic leading-none text-accent">{String(rank).padStart(2, "0")}</span><span className="text-xs uppercase tracking-[0.14em] text-muted">An alternative worth considering</span></div>
      <div className="relative flex h-60 items-center justify-center bg-card p-7">
        <ProductImage src={resultImageSrc(item)} alt={item.brand + " " + item.model} width={280} height={160} sizes="(min-width: 768px) 280px, 80vw" loading="lazy" className="max-h-36 w-full object-contain" />
      </div>
      <div className="flex flex-1 flex-col py-6">
        <h3 className="text-2xl font-semibold leading-snug tracking-tight text-foreground">{item.brand} {cleanModelName(item.model)}</h3>
        {configuration && <p className="mt-2 text-sm leading-relaxed text-muted">{configuration}</p>}
        <p className="mt-4 text-2xl font-semibold tracking-tight">{price ?? "Price unavailable"}</p>
        {item.priceStale && price && <p className="mt-1 text-sm text-accent-warning">Price may be outdated</p>}
        {budgetText && <p className={"mt-2 text-sm " + (status.kind === "over" ? "text-accent-danger" : "text-accent")}>{budgetText}</p>}
        {strength && <p className="mt-5 text-sm leading-relaxed text-foreground"><span className="font-semibold">Why it fits: </span>{strength}</p>}
        {tradeoff && <p className="mt-3 text-sm leading-relaxed text-muted"><span className="font-medium">Consider: </span>{tradeoff}</p>}
        <div className="mt-auto pt-6"><Link href={detailHref(item)} className={buttonVariants({ variant: "outline" })}>View laptop <ArrowUpRight className="size-4" aria-hidden="true" /></Link></div>
      </div>
    </article>
  )
}
