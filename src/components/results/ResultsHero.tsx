"use client"

import Link from "next/link"
import { FScoreMeter } from "@/components/charts/f-score-meter"
import { ProductImage } from "@/components/ui/product-image"
import { buttonVariants } from "@/components/ui/button"
import type { RankedItemDTO } from "@/lib/recommend/v3/types"
import {
  cleanModelName,
  friendlyConfigurationFromSpecs,
  friendlyUseCase,
} from "@/lib/laptop-display"
import {
  budgetFitLine,
  budgetStatus,
  detailHref,
  formatPercent,
  formatPriceShort,
  resultImageSrc,
  tierLabel,
  verdictFor,
} from "@/lib/results-presentation"
import type { BudgetRange } from "@/lib/results-presentation"
import { cn } from "@/lib/utils"
import { ScoreBars } from "./ScoreBars"

interface ResultsHeroProps {
  item: RankedItemDTO
  rank: number
  total: number
  budget?: BudgetRange | null
}

/**
 * Best-match report: rank stamp, image plate, serif name, verdict, localized
 * price with budget fit, confidence, W/C/V bars and the two primary actions.
 */
export function ResultsHero({ item, rank, total, budget }: ResultsHeroProps) {
  const price = formatPriceShort(item.price, item.currency)
  const status = budgetStatus(item.price, budget)
  const budgetText = budgetFitLine(status, item.currency)
  const displayName = cleanModelName(item.model)
  const useCase = friendlyUseCase({
    brand: item.brand,
    model: item.model,
    gpuType: typeof item.specs.gpuType === "string" ? item.specs.gpuType : undefined,
    displaySize: typeof item.specs.displaySize === "number" ? item.specs.displaySize : undefined,
    weight: typeof item.specs.weight === "number" ? item.specs.weight : undefined,
  })
  const configuration = friendlyConfigurationFromSpecs(item.specs)

  return (
    <section
      aria-labelledby="best-match-heading"
      className="border border-border bg-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3 sm:px-7">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
          Best match · #{rank} of {total}
        </p>
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
          {tierLabel(item.confidence)} confidence
        </p>
      </div>

      <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <div className="flex h-56 items-center justify-center border border-border bg-paper p-4">
            <ProductImage
              src={resultImageSrc(item)}
              alt={`${item.brand} ${item.model}`}
              width={320}
              height={220}
              sizes="(min-width: 1024px) 320px, 60vw"
              priority
              className="h-full w-full object-contain"
            />
          </div>
          <div className="mt-4">
            <FScoreMeter score={item.scores.overall} />
          </div>
        </div>

        <div className="min-w-0 lg:col-span-8">
          <h2
            id="best-match-heading"
            className="text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl"
          >
            {item.brand} {displayName}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {useCase}
            {configuration ? ` · ${configuration}` : ""}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-foreground">{verdictFor(item)}</p>

          <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-2 border-y border-border py-3">
            <span className="font-mono text-xl text-foreground">
              {price ?? "Price unavailable"}
            </span>
            {item.priceStale && price != null && (
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-accent-warning">
                stale price
              </span>
            )}
            {item.variant && configuration && (
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                {configuration}
              </span>
            )}
            {budgetText != null && (
              <span
                className={cn(
                  "border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em]",
                  status.kind === "over"
                    ? "border-accent-danger/50 text-accent-danger"
                    : "border-border text-muted"
                )}
              >
                {budgetText}
              </span>
            )}
          </div>

          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <div>
              <p className="data-label">Scores</p>
              <div className="mt-2">
                <ScoreBars w={item.scores.W} c={item.scores.C} v={item.scores.V} />
              </div>
            </div>
            <div>
              <p className="data-label">Confidence factors</p>
              {item.confidenceFactors.length > 0 ? (
                <ul className="mt-2 space-y-1">
                  {item.confidenceFactors.slice(0, 4).map((f, i) => (
                    <li key={i} className="text-xs leading-relaxed text-muted">
                      · {f}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-muted">
                  Data completeness {formatPercent(item.dataCompleteness)}.
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <Link href={detailHref(item)} className={buttonVariants()}>
              View full specs
            </Link>
            <Link href="/quiz" className={buttonVariants({ variant: "outline" })}>
              Refine answers
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
