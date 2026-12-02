"use client"

import { memo } from "react"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { formatPrice } from "@/lib/utils"
import { cleanModelName, friendlyUseCase } from "@/lib/laptop-display"
import { ProductImage } from "@/components/ui/product-image"
import type { CatalogLaptop } from "@/lib/types"

/**
 * Catalog entry card: image plate, serif name, ruled spec list, price and an
 * arrow. No icons — the labels carry the structure, which keeps the grid calm.
 */
export const LaptopCard = memo(function LaptopCard({
  laptop,
  priority,
}: {
  laptop: CatalogLaptop
  priority?: boolean
}) {
  // Phase 2a: prefer the slug URL; legacy ids contain spaces and must be encoded.
  const href = laptop.slug
    ? `/laptops/${laptop.slug}`
    : `/laptops/${encodeURIComponent(laptop.id)}`
  const displayName = cleanModelName(laptop.model)
  const useCase = friendlyUseCase(laptop)

  return (
    <Link
      href={href}
      className="group flex flex-col border border-border bg-card transition-colors hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <div className="relative flex h-40 items-center justify-center border-b border-border bg-paper p-5">
        <ProductImage
          src={laptop.imageUrl}
          alt={`${laptop.brand} ${laptop.model}`}
          width={220}
          height={120}
          priority={priority}
          sizes="(max-width: 640px) 45vw, 220px"
          className="max-h-28 object-contain"
        />
        {laptop.isPopular && (
          <span className="absolute left-3 top-3 border border-accent/40 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-accent">
            Popular
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
          {laptop.brand} · {laptop.os}
        </p>
        <h3
          className="mt-1 text-xl font-semibold leading-tight text-foreground transition-colors group-hover:text-accent"
          title={`${laptop.brand} ${laptop.model}${laptop.variant ? ` — ${laptop.variant}` : ""}`}
        >
          {displayName}
        </h3>
        <p className="mt-1 text-xs text-muted">{useCase}</p>

        <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border pt-3">
          <div>
            <dt className="data-label">CPU</dt>
            <dd className="mt-0.5 truncate text-xs text-foreground" title={`${laptop.cpuBrand} ${laptop.cpuFamily}`}>
              {laptop.cpuFamily}
            </dd>
          </div>
          <div>
            <dt className="data-label">Memory</dt>
            <dd className="mt-0.5 text-xs text-foreground">{laptop.ramAmount} GB</dd>
          </div>
          <div>
            <dt className="data-label">Storage</dt>
            <dd className="mt-0.5 text-xs text-foreground">
              {laptop.storageAmount} GB {laptop.storageType}
            </dd>
          </div>
          <div>
            <dt className="data-label">Display</dt>
            <dd className="mt-0.5 text-xs text-foreground">
              {laptop.displaySize}&quot;
              {laptop.displayResolution ? ` ${laptop.displayResolution}` : ""}
            </dd>
          </div>
        </dl>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-3">
          <div>
            <p className="data-label">From</p>
            {laptop.price != null ? (
              <span className="font-mono text-sm text-foreground">
                {formatPrice(laptop.price, laptop.currency)}
              </span>
            ) : (
              <span className="font-mono text-[10px] uppercase text-muted">Unavailable</span>
            )}
          </div>
          <span className="inline-flex size-8 items-center justify-center border border-border text-muted transition-colors group-hover:border-accent group-hover:text-accent">
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  )
})

export function SkeletonCard() {
  return (
    <div className="animate-pulse border border-border bg-card p-4">
      <div className="mb-4 h-40 border border-border bg-paper" />
      <div className="mb-3 space-y-2">
        <div className="h-3 w-1/3 rounded-sm bg-secondary-soft" />
        <div className="h-5 w-3/4 rounded-sm bg-secondary-soft" />
      </div>
      <div className="mb-4 grid grid-cols-2 gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-8 rounded-sm bg-secondary-soft" />
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-border pt-3">
        <div className="h-4 w-20 rounded-sm bg-secondary-soft" />
        <div className="h-8 w-8 rounded-sm bg-secondary-soft" />
      </div>
    </div>
  )
}
