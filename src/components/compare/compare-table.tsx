"use client"

import type { KeyboardEvent } from "react"
import Link from "next/link"
import { BuyButton } from "@/components/product/buy-button"
import { ProductImage } from "@/components/ui/product-image"
import { cleanModelName } from "@/lib/laptop-display"
import { compareHref, removeCompareId } from "@/lib/compare-select"
import type { VisibleCompareRow } from "./compare-rows"

export interface CompareTableColumn {
  id: string; brand: string; model: string; variant: string | null; imageUrl: string | null;
  detailHref: string; priceLabel: string; priceStale: boolean; buyHref: string | null;
}
export interface RivalSuggestion { id: string; label: string; href: string }
interface CompareTableProps {
  columns: CompareTableColumn[]; rows: VisibleCompareRow[]; hiddenCount: number;
  ids: string[]; allowRemove: boolean; suggestions?: RivalSuggestion[];
}

function handleTableScrollKeyDown(e: KeyboardEvent<HTMLDivElement>) {
  // Do not intercept keys belonging to a nested interactive control.
  if (e.target !== e.currentTarget || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return
  e.preventDefault()
  e.currentTarget.scrollBy({ left: e.key === "ArrowLeft" ? -160 : 160 })
}

/** One aligned comparison at every size; sticky identities keep differences readable. */
export function CompareTable({ columns, rows, hiddenCount, ids, allowRemove, suggestions }: CompareTableProps) {
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">The differences, side by side</h2>
        <p className="text-sm text-muted">Swipe or scroll to explore every laptop.</p>
      </div>
      <div role="region" aria-label="Laptop comparison table, horizontally scrollable" tabIndex={0} onKeyDown={handleTableScrollKeyDown} className="max-h-[78vh] overflow-auto border-y border-foreground bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
        <table className="w-full min-w-[560px] border-separate border-spacing-0 text-sm">
          <caption className="sr-only">Regional prices and differing specifications for the selected laptops.</caption>
          <thead className="sticky top-0 z-20">
            <tr>
              <th scope="col" className="sticky left-0 z-30 w-28 min-w-28 border-b border-r border-border bg-card p-4 text-left align-bottom font-medium text-muted sm:w-40">What matters</th>
              {columns.map((col, i) => (
                <th scope="col" key={col.id} className="min-w-52 border-b border-border bg-card p-4 text-left align-top font-normal sm:min-w-64 sm:p-6">
                  <div className="mb-3 flex h-24 items-center justify-center rounded-[8px] bg-background p-3">
                    <ProductImage src={col.imageUrl} alt={col.brand + " " + col.model} width={180} height={100} sizes="180px" className="max-h-20 w-auto object-contain" />
                  </div>
                  <p className="flex items-baseline gap-3 text-xs uppercase tracking-[0.1em] text-muted"><span className="font-display text-3xl italic text-accent">{String(i + 1).padStart(2, "0")}</span>{col.brand}</p>
                  <Link href={col.detailHref} className="mt-1 block text-base font-semibold leading-snug hover:text-accent">{cleanModelName(col.model)}</Link>
                  <p className="mt-3 text-lg font-semibold">{col.priceLabel}</p>
                  {col.priceStale && <p className="mt-1 text-xs text-accent-warning">Price may be outdated</p>}
                  {allowRemove && <Link href={compareHref(removeCompareId(ids, col.id))} aria-label={"Remove " + col.brand + " " + col.model + " from comparison"} className="mt-2 inline-flex min-h-11 items-center text-sm text-muted underline underline-offset-4 hover:text-accent">Remove</Link>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={row.label} className={rowIndex % 2 ? "bg-background/50" : "bg-card"}>
                <th scope="row" className="sticky left-0 z-10 border-b border-r border-border bg-card px-4 py-5 text-left text-sm font-medium text-muted">{row.label}</th>
                {row.cells.map((cell, i) => <td key={columns[i].id} className="border-b border-border px-4 py-5 align-top leading-relaxed sm:px-6">{cell === "—" ? <span className="text-muted">Not listed</span> : cell}</td>)}
              </tr>
            ))}
            <tr>
              <th scope="row" className="sticky left-0 z-10 border-r border-border bg-card p-4 text-left font-medium text-muted">Next step</th>
              {columns.map(col => <td key={col.id} className="p-4 sm:p-6">{col.buyHref ? <BuyButton href={col.buyHref} size="sm" label="View offer" className="w-full" /> : <Link href={col.detailHref} className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">Explore laptop →</Link>}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
      {hiddenCount > 0 && <p className="mt-4 text-sm leading-relaxed text-muted">{hiddenCount} identical specification{hiddenCount === 1 ? "" : "s"} hidden so you can focus on what changes.</p>}
      {rows.length === 0 && columns.length > 1 && <p className="mt-4 rounded-[8px] bg-secondary p-4 text-sm leading-relaxed">These laptops list the same specifications. Compare their regional offers or open each laptop for its complete details.</p>}
      {suggestions && suggestions.length > 0 && <section aria-labelledby="add-rival-heading" className="mt-12 border-y border-border py-6">
        <h2 id="add-rival-heading" className="text-lg font-semibold">Add another perspective</h2>
        <p className="mt-2 text-sm text-muted">Similar graphics class or screen size. These suggestions are not personalized rankings.</p>
        <ul className="mt-4 divide-y divide-border">{suggestions.map(s => <li key={s.id}><Link href={s.href} className="flex min-h-14 items-center justify-between gap-4 py-3 text-sm font-medium hover:text-accent">{s.label}<span aria-hidden="true">+</span></Link></li>)}</ul>
      </section>}
    </div>
  )
}
