"use client"

import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import type { RankedItemDTO } from "@/lib/recommend/v3/types"
import { ProductImage } from "@/components/ui/product-image"
import {
  cleanModelName,
  friendlyConfigurationFromSpecs,
  friendlyUseCase,
} from "@/lib/laptop-display"
import {
  budgetFitLine,
  budgetStatus,
  detailHref,
  dimLabel,
  formatPriceShort,
  resultImageSrc,
} from "@/lib/results-presentation"
import type { BudgetRange } from "@/lib/results-presentation"
import { cn } from "@/lib/utils"

/**
 * Runner-up row: rank, image, name, one evidence line, localized price with a
 * compact budget tag, overall score, and a details link. Rows are ruled, not
 * boxed, so the list reads as one ranked ledger.
 */
export function OptionCard({
  item,
  rank,
  budget,
}: {
  item: RankedItemDTO
  rank: number
  budget?: BudgetRange | null
}) {
  const price = formatPriceShort(item.price, item.currency)
  const status = budgetStatus(item.price, budget)
  const budgetText = budgetFitLine(status, item.currency, true)
  const displayName = cleanModelName(item.model)
  const useCase = friendlyUseCase({
    brand: item.brand,
    model: item.model,
    gpuType: typeof item.specs.gpuType === "string" ? item.specs.gpuType : undefined,
    displaySize: typeof item.specs.displaySize === "number" ? item.specs.displaySize : undefined,
    weight: typeof item.specs.weight === "number" ? item.specs.weight : undefined,
  })
  const configuration = friendlyConfigurationFromSpecs(item.specs)
  const strengths = Array.isArray(item.strengths) ? item.strengths : []
  const compromises = Array.isArray(item.compromises) ? item.compromises : []
  const evidenceLine =
    strengths.length > 0
      ? strengths[0].evidence
      : compromises.length > 0
        ? `Trade-off: ${dimLabel(compromises[0])}`
        : null

  return (
    <article className="group grid grid-cols-[2rem_4rem_1fr] items-start gap-4 border-t border-border py-5 first:border-t-0 sm:grid-cols-[2.5rem_5rem_1fr_auto] sm:items-center">
      <span className="font-mono text-xs text-text-tertiary">
        {String(rank).padStart(2, "0")}
      </span>

      <div className="flex size-16 items-center justify-center border border-border bg-paper p-1.5 sm:size-20">
        <ProductImage
          src={resultImageSrc(item)}
          alt={`${item.brand} ${item.model}`}
          width={96}
          height={64}
          sizes="96px"
          loading="lazy"
          className="max-h-full w-auto object-contain"
        />
      </div>

      <div className="min-w-0 sm:pr-6">
        <h3 className="truncate text-sm font-semibold text-foreground sm:text-base">
          {item.brand} {displayName}
        </h3>
        <p className="mt-0.5 truncate text-xs text-muted">
          {useCase}
          {configuration ? ` · ${configuration}` : ""}
        </p>
        <p className="mt-1 font-mono text-[11px] text-muted">
          {price ?? "Price unavailable"}
          {item.priceStale && price != null && " · stale"}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          {budgetText != null && (
            <span
              className={cn(
                "border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em]",
                status.kind === "over"
                  ? "border-accent-danger/50 text-accent-danger"
                  : "border-border text-muted"
              )}
            >
              {budgetText}
            </span>
          )}
          {evidenceLine && (
            <span className="line-clamp-1 text-xs text-muted">{evidenceLine}</span>
          )}
        </div>
      </div>

      <div className="col-span-3 flex items-center justify-between gap-4 border-t border-border pt-3 sm:col-span-1 sm:block sm:border-0 sm:pt-0 sm:text-right">
        <span className="text-2xl font-semibold text-foreground">{item.scores.overall}</span>
        <span className="ml-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted sm:ml-0 sm:block">
          overall
        </span>
        <Link
          href={detailHref(item)}
          className="inline-flex min-h-9 items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-accent hover:text-accent-hover sm:mt-1 sm:flex"
        >
          Details
          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}
