"use client"

import { useEffect, useId, useState } from "react"
import Link from "next/link"
import { Search } from "lucide-react"
import { addCompareId, compareHref, MAX_COMPARE_IDS } from "@/lib/compare-select"
import { cleanModelName } from "@/lib/laptop-display"

interface SearchLaptop { id: string; brand: string; model: string }
interface SearchResult { query: string; items: SearchLaptop[]; error: string }

export function ComparePicker({ ids, region }: { ids: string[]; region: string }) {
  const inputId = useId()
  const [query, setQuery] = useState("")
  const [result, setResult] = useState<SearchResult | null>(null)
  const trimmed = query.trim()
  useEffect(() => {
    if (trimmed.length < 2 || ids.length >= MAX_COMPARE_IDS) return
    const controller = new AbortController()
    const timeout = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: trimmed, region })
        const response = await fetch("/api/laptops/search?" + params, { signal: controller.signal })
        if (!response.ok) throw new Error("Search unavailable")
        const data = await response.json() as { laptops: SearchLaptop[] }
        if (!controller.signal.aborted) setResult({ query: trimmed, items: data.laptops, error: "" })
      } catch {
        if (!controller.signal.aborted) setResult({ query: trimmed, items: [], error: "Search is unavailable. Try again, or browse the catalog." })
      }
    }, 300)
    return () => { clearTimeout(timeout); controller.abort() }
  }, [trimmed, region, ids.length])
  const current = result?.query === trimmed ? result : null
  return (
    <section aria-label="Add laptops to comparison" className="mb-10 border-y border-border py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3"><label htmlFor={inputId} className="text-base font-semibold">Choose your comparison</label><span className="text-sm text-muted">{ids.length} of {MAX_COMPARE_IDS} laptops selected</span></div>
      {ids.length >= MAX_COMPARE_IDS ? <p className="mt-3 text-sm text-muted">Your comparison is full. Remove a laptop below to add another.</p> : <>
        <div className="relative mt-4"><Search className="pointer-events-none absolute left-4 top-4 size-4 text-muted" aria-hidden="true" /><input id={inputId} type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search a brand or model to add…" autoComplete="off" className="min-h-12 w-full rounded-[8px] border border-border bg-background pl-11 pr-4 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" /></div>
        {trimmed.length >= 2 && <div className="mt-4" aria-busy={!current}>
          <p role="status" className="text-sm text-muted">{!current ? "Searching…" : current.error || (current.items.length ? "Select a laptop to add it." : "No laptops found. Try a different brand or model.")}</p>
          {current && !current.error && <ul className="mt-2 divide-y divide-border">{current.items.slice(0, 6).map(laptop => <li key={laptop.id}>{ids.includes(laptop.id) ? <span className="flex min-h-12 items-center justify-between gap-4 py-3 text-sm text-muted">{laptop.brand} {cleanModelName(laptop.model)}<span>Selected</span></span> : <Link href={compareHref(addCompareId(ids, laptop.id))} className="flex min-h-12 items-center justify-between gap-4 py-3 text-sm font-medium hover:text-accent">{laptop.brand} {cleanModelName(laptop.model)}<span className="text-accent" aria-hidden="true">+ Add</span></Link>}</li>)}</ul>}
        </div>}
      </>}
    </section>
  )
}
