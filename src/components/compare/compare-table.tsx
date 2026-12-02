"use client"

import type { KeyboardEvent } from "react"
import Link from "next/link"
import { BuyButton } from "@/components/product/buy-button"
import { ProductImage } from "@/components/ui/product-image"
import { cleanModelName } from "@/lib/laptop-display"
import { compareHref, removeCompareId } from "@/lib/compare-select"
import type { VisibleCompareRow } from "./compare-rows"

// Arrow keys scroll the horizontally scrollable table region so keyboard-only
// users can reach off-screen columns (WCAG 2.1.1, kept from legacy compare).
function handleTableScrollKeyDown(e: KeyboardEvent<HTMLDivElement>) {
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
  e.preventDefault()
  e.currentTarget.scrollBy({ left: e.key === "ArrowLeft" ? -120 : 120 })
}

export interface CompareTableColumn {
  id: string
  brand: string
  model: string
  variant: string | null
  imageUrl: string | null
  detailHref: string
  /** Pre-formatted region price ("Price unavailable" when no offer). */
  priceLabel: string
  priceStale: boolean
  buyHref: string | null
}

export interface RivalSuggestion {
  id: string
  label: string
  href: string
}

interface CompareTableProps {
  columns: CompareTableColumn[]
  rows: VisibleCompareRow[]
  hiddenCount: number
  /** Current column ids (drives remove links). */
  ids: string[]
  /** Render per-column remove links (only when >1 column). */
  allowRemove: boolean
  suggestions?: RivalSuggestion[]
}

function nameOf(c: CompareTableColumn): string {
  return `${c.brand} ${c.model}${c.variant ? ` (${c.variant})` : ""}`
}

/**
 * Comparison ledger. Mobile gets one stacked spec sheet per laptop; desktop
 * gets a sticky-label table with hairline rules, mono values and no elevation.
 */
export function CompareTable({
  columns,
  rows,
  hiddenCount,
  ids,
  allowRemove,
  suggestions,
}: CompareTableProps) {
  return (
    <div>
      {/* Mobile: stacked per-laptop spec sheets */}
      <div className="space-y-4 sm:hidden">
        {columns.map((col, index) => (
          <article key={col.id} className="border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-4 py-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                Unit {String(index + 1).padStart(2, "0")}
              </span>
              {allowRemove && columns.length > 1 && (
                <Link
                  href={compareHref(removeCompareId(ids, col.id))}
                  aria-label={`Remove ${nameOf(col)} from comparison`}
                  className="inline-flex min-h-9 items-center font-mono text-[10px] uppercase tracking-[0.1em] text-muted hover:text-foreground"
                >
                  Remove
                </Link>
              )}
            </div>
            <div className="flex h-40 items-center justify-center border-b border-border bg-paper p-4">
              <ProductImage
                src={col.imageUrl}
                alt={`${col.brand} ${col.model}`}
                width={240}
                height={150}
                sizes="(max-width: 640px) 80vw, 240px"
                className="max-h-36 object-contain"
              />
            </div>
            <div className="px-4 py-4">
              <Link
                href={col.detailHref}
                className="font-serif text-2xl leading-tight text-foreground transition-colors hover:text-accent"
              >
                {col.brand} {cleanModelName(col.model)}
              </Link>
              <p className="mt-2 font-mono text-base text-foreground">
                {col.priceLabel}
                {col.priceStale && (
                  <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.08em] text-accent-warning">
                    may be outdated
                  </span>
                )}
              </p>
            </div>
            <dl className="border-t border-border">
              {rows.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-[8.5rem_1fr] gap-3 border-b border-border px-4 py-2.5 last:border-b-0"
                >
                  <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                    {row.label}
                  </dt>
                  <dd className="text-right font-mono text-xs text-foreground">
                    {row.cells[columns.indexOf(col)]}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-border p-4">
              <BuyButton href={col.buyHref} size="sm" label="View offer" className="w-full" />
            </div>
          </article>
        ))}
      </div>

      {/* Desktop: sticky-first-column table */}
      <div className="hidden border border-border bg-card sm:block">
        <div
          role="region"
          aria-label="Laptop comparison table, horizontally scrollable"
          tabIndex={0}
          onKeyDown={handleTableScrollKeyDown}
          className="overflow-x-auto focus-visible:outline-none"
        >
          <table className="w-full min-w-[600px] border-collapse">
            <thead>
              <tr className="border-b border-border bg-paper">
                <th className="sticky left-0 z-10 min-w-[150px] border-r border-border bg-paper px-4 py-3 text-left font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
                  Spec
                </th>
                {columns.map((col) => (
                  <th key={col.id} className="min-w-[210px] px-4 pb-4 pt-4 text-left align-top">
                    <div className="mb-3 flex h-24 items-center justify-center border border-border bg-paper p-2">
                      <ProductImage
                        src={col.imageUrl}
                        alt={`${col.brand} ${col.model}`}
                        width={160}
                        height={100}
                        sizes="160px"
                        className="max-h-20 object-contain"
                      />
                    </div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
                      {col.brand}
                    </p>
                    <Link
                      href={col.detailHref}
                      className="mt-0.5 block font-serif text-lg leading-tight text-foreground transition-colors hover:text-accent"
                    >
                      {cleanModelName(col.model)}
                    </Link>
                    <p className="mt-1.5 font-mono text-sm text-foreground">
                      {col.priceLabel}
                      {col.priceStale && (
                        <span className="ml-1 font-mono text-[9px] uppercase text-accent-warning">
                          stale
                        </span>
                      )}
                    </p>
                    {allowRemove && columns.length > 1 && (
                      <Link
                        href={compareHref(removeCompareId(ids, col.id))}
                        aria-label={`Remove ${nameOf(col)} from comparison`}
                        className="mt-1 inline-flex min-h-8 items-center font-mono text-[10px] uppercase tracking-[0.08em] text-muted transition-colors hover:text-foreground"
                      >
                        Remove
                      </Link>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-border last:border-b-0 hover:bg-card-hover/60">
                  <td className="sticky left-0 z-10 border-r border-border bg-card px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
                    {row.label}
                  </td>
                  {row.cells.map((cell, i) => (
                    <td key={columns[i].id} className="px-4 py-2.5 font-mono text-xs text-foreground">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td className="sticky left-0 z-10 border-r border-border bg-card px-4 py-3" />
                {columns.map((col) => (
                  <td key={col.id} className="px-4 py-3">
                    <BuyButton href={col.buyHref} size="sm" className="w-full" label="View offer" />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {hiddenCount > 0 && (
        <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
          {hiddenCount} identical spec{hiddenCount === 1 ? "" : "s"} hidden — every laptop
          compared lists the same value.
        </p>
      )}

      {suggestions && suggestions.length > 0 && (
        <section aria-labelledby="add-rival-heading" className="mt-8 border border-border bg-card">
          <div className="border-b border-border px-5 py-3">
            <h2
              id="add-rival-heading"
              className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted"
            >
              Add a rival
            </h2>
          </div>
          <ul className="divide-y divide-border">
            {suggestions.map((s, i) => (
              <li key={s.id}>
                <Link
                  href={s.href}
                  className="flex min-h-11 items-center gap-3 px-5 py-3 text-sm text-foreground transition-colors hover:bg-card-hover hover:text-accent"
                >
                  <span className="font-mono text-[10px] text-text-tertiary">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {s.label}
                  <span className="ml-auto font-mono text-xs text-text-tertiary">+</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
