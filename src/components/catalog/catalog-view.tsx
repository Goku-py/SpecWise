"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import Link from "next/link"
import { Search, Loader2, ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { pageCount, pageRange } from "@/lib/catalog-page"
import { LaptopCard, SkeletonCard } from "./laptop-card"
import { Button } from "@/components/ui/button"
import type { CatalogLaptop } from "@/lib/types"
import type { RegionConfig } from "@/lib/regions"

const PAGE_LINK_CLASS =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-sm border border-border px-2.5 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"

type SearchState = {
  query: string
  region: string
  items: CatalogLaptop[]
  capped: boolean
  limit: number
  error: string
}

// Sliding window of 7 page links, so a large catalog never renders hundreds.
function visiblePages(page: number, count: number): number[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1)
  const start = Math.min(Math.max(page - 3, 0), count - 7)
  return Array.from({ length: 7 }, (_, i) => start + i + 1)
}

export function CatalogView({
  initialLaptops,
  initialRegion,
  initialQuery,
  initialPage,
  total,
  pageSize,
}: {
  initialLaptops: CatalogLaptop[]
  initialRegion: RegionConfig
  initialQuery: string
  initialPage: number
  total: number
  pageSize: number
}) {
  const [query, setQuery] = useState(initialQuery)
  // Results are keyed by the query that produced them, so a response for an
  // older query can never render under the current one.
  const [searchState, setSearchState] = useState<SearchState | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const requestRef = useRef(0)
  const trimmedQuery = query.trim()

  // Keyboard shortcut: "/" focuses search
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [])

  const search = useCallback(async (q: string, regionCode: string) => {
    const requestId = ++requestRef.current
    try {
      const params = new URLSearchParams()
      params.set("q", q)
      if (regionCode) params.set("region", regionCode)
      const res = await fetch(`/api/laptops/search?${params}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = (await res.json()) as {
        laptops?: CatalogLaptop[]
        capped?: boolean
        limit?: number
      }
      if (requestRef.current !== requestId) return
      setSearchState({
        query: q,
        region: regionCode,
        items: data.laptops ?? [],
        capped: Boolean(data.capped),
        limit: data.limit ?? 20,
        error: "",
      })
    } catch {
      if (requestRef.current !== requestId) return
      setSearchState({
        query: q,
        region: regionCode,
        items: [],
        capped: false,
        limit: 20,
        error: "Failed to load laptops. Check your connection and try again.",
      })
    }
  }, [])

  // Empty query means "show this catalog page" — the server already sent those
  // rows, so no request is made. Only real search terms hit /api/laptops/search.
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    // One-character queries return the whole catalog server-side; wait for 2.
    if (trimmedQuery.length < 2) return
    debounceRef.current = setTimeout(() => search(trimmedQuery, initialRegion.code), 300)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [trimmedQuery, initialRegion.code, search])

  const isSearch = trimmedQuery.length >= 2
  const searchResult =
    isSearch && searchState?.query === trimmedQuery && searchState.region === initialRegion.code
      ? searchState
      : null
  const laptops = isSearch ? (searchResult?.items ?? []) : initialLaptops
  const showSkeletons = isSearch && searchResult === null
  const failure = Boolean(searchResult?.error)

  const range = pageRange(initialPage, pageSize, total)
  const pages = pageCount(total, pageSize)
  const showPagination = !trimmedQuery && pages > 1
  const pageHref = (n: number) => (n === 1 ? "/laptops" : `/laptops?page=${n}`)

  const countLabel = isSearch
    ? searchResult?.capped
      ? `Top ${searchResult.limit} matches shown`
      : laptops.length === 1
        ? "1 laptop found"
        : `${laptops.length} laptops found`
    : trimmedQuery.length === 1
      ? "Type at least 2 characters to search"
      : `Showing ${range.start}–${range.end} of ${total} laptops`

  return (
    <div className="mx-auto max-w-[88rem] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
        <Link href="/" className="transition-colors hover:text-foreground">
          Home
        </Link>
        <span className="mx-2 text-text-tertiary">/</span>
        <span className="text-foreground">Catalog</span>
      </nav>

      <div className="mb-8 grid gap-6 border-b border-border pb-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <p className="kicker mb-3">Catalog</p>
          <h1 className="text-heading text-foreground">The catalog.</h1>
        </div>
        <div className="lg:col-span-5">
          <p className="lede lg:ml-auto">
            Laptops available in{" "}
            <span className="font-medium text-foreground">
              {initialRegion.label} ({initialRegion.code})
            </span>
            . Search by brand or model for specs, prices and the reasoning behind
            each pick.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-5">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          ref={searchInputRef}
          type="search"
          aria-label="Search laptops by brand or model"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by brand or model…"
          className={cn(
            "h-12 w-full rounded-sm border border-border bg-card pl-11 pr-16 text-sm text-foreground",
            "placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/30",
            "transition-colors"
          )}
        />
        {!query && !showSkeletons && (
          <kbd className="absolute right-3 top-1/2 hidden -translate-y-1/2 items-center border border-border bg-paper px-2 py-0.5 font-mono text-[10px] text-muted sm:inline-flex">
            /
          </kbd>
        )}
        {showSkeletons && (
          <Loader2 className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted" aria-hidden="true" />
        )}
      </div>

      <p
        role="status"
        aria-live="polite"
        className="mb-5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted"
      >
        {!showSkeletons && (isSearch || total > 0) ? countLabel : "Searching…"}
      </p>

      {showSkeletons ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : laptops.length === 0 ? (
        <div className="border border-border bg-card px-6 py-16 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
            {failure ? "Connection error / 00" : "No matches / 00"}
          </p>
          <h2 className="mt-3 font-serif text-3xl text-foreground">
            {failure ? "Something went wrong" : "No laptops found"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            {failure
              ? "Failed to load laptops. Check your connection and try again."
              : isSearch
                ? `No results for "${trimmedQuery}". Try a different search term.`
                : "No laptops in the catalog yet."}
          </p>
          {failure && (
            <Button
              onClick={() => {
                setSearchState(null)
                void search(trimmedQuery, initialRegion.code)
              }}
              className="mt-5"
            >
              Try again
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {laptops.map((laptop, i) => (
              <LaptopCard key={laptop.id} laptop={laptop} priority={i === 0} />
            ))}
          </div>

          {showPagination && (
            <nav aria-label="Catalog pages" className="mt-10 flex flex-wrap items-center justify-center gap-1.5">
              {initialPage > 1 ? (
                <Link
                  href={pageHref(initialPage - 1)}
                  rel="prev"
                  aria-label="Previous page"
                  className={cn(PAGE_LINK_CLASS, "gap-1 hover:bg-card-hover")}
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Prev
                </Link>
              ) : (
                <span className={cn(PAGE_LINK_CLASS, "cursor-not-allowed gap-1 text-muted/50")}>
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Prev
                </span>
              )}

              {visiblePages(initialPage, pages).map((n) =>
                n === initialPage ? (
                  <span
                    key={n}
                    aria-current="page"
                    className={cn(PAGE_LINK_CLASS, "border-accent bg-accent text-[var(--on-signal)]")}
                  >
                    {n}
                  </span>
                ) : (
                  <Link
                    key={n}
                    href={pageHref(n)}
                    aria-label={`Page ${n}`}
                    className={cn(PAGE_LINK_CLASS, "hover:bg-card-hover")}
                  >
                    {n}
                  </Link>
                )
              )}

              {initialPage < pages ? (
                <Link
                  href={pageHref(initialPage + 1)}
                  rel="next"
                  aria-label="Next page"
                  className={cn(PAGE_LINK_CLASS, "gap-1 hover:bg-card-hover")}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <span className={cn(PAGE_LINK_CLASS, "cursor-not-allowed gap-1 text-muted/50")}>
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  )
}
