"use client"

import { useState } from "react"
import Image from "next/image"
import { Laptop } from "lucide-react"
import { cn } from "@/lib/utils"
import { productImageAlt, resolveProductImage } from "@/lib/product-image"
import { illustrativePhotoFor } from "@/lib/illustrative-images"

/**
 * Deliberate SpecWise stand-in (Phase 1 v4, updated): when a row has no verified
 * product photo, show a licensed, clearly-labelled illustrative photograph
 * instead of an empty box. It is NOT the exact model; the badge and the
 * accessible label both say so. Deterministic per laptop name, so the same
 * device always gets the same stand-in.
 */
export function ProductImageFallback({
  alt,
  width,
  height,
  className,
  priority,
}: {
  alt: string
  width: number
  height: number
  className?: string
  priority?: boolean
}) {
  const compact = width < 140 || height < 120
  const photo = illustrativePhotoFor(alt)
  const [failed, setFailed] = useState(false)
  return (
    <div
      role="img"
      aria-label={failed ? `Product image unavailable for ${alt}` : `Illustrative photo for ${alt} — not the exact model`}
      style={{ aspectRatio: `${width} / ${height}`, width: `min(100%, ${width}px)` }}
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-sm bg-secondary-soft",
        className
      )}
    >
      {failed ? <Laptop aria-hidden="true" className="size-12 text-muted" strokeWidth={1} /> : <Image
        src={photo}
        alt=""
        aria-hidden
        fill
        priority={priority}
        sizes={compact ? "120px" : `${width}px`}
        className="object-cover"
        onError={() => setFailed(true)}
      />}
      <span
        className={cn(
          "absolute bottom-1.5 left-1.5 border border-border bg-background/90 px-1.5 py-0.5 font-mono uppercase tracking-[0.08em] text-muted",
          compact ? "text-xs" : "text-xs"
        )}
      >
        {failed ? "Image unavailable" : "Illustrative"}
      </span>
    </div>
  )
}

export function ProductImage({
  src,
  alt,
  width,
  height,
  className,
  priority,
  loading,
  sizes,
}: {
  src: string | null
  alt: string
  width: number
  height: number
  className?: string
  priority?: boolean
  loading?: "lazy" | "eager"
  sizes?: string
}) {
  // Error latch keyed by src: a failed URL stays fallback, but a NEW url
  // retries automatically (no effect needed — comparison, not setState).
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const error = failedSrc !== null && failedSrc === src

  // Shared resolver: allowlisted https image or deliberate fallback — legacy
  // non-Unsplash/malformed rows degrade here instead of crashing next/image.
  const resolved = error ? { kind: "fallback" as const } : resolveProductImage(src)
  if (resolved.kind === "fallback") {
    return <ProductImageFallback alt={alt} width={width} height={height} className={className} priority={priority} />
  }

  return (
    <Image
      src={resolved.src}
      alt={alt}
      width={width}
      height={height}
      className={cn("h-auto w-auto shrink-0", className)}
      onError={() => setFailedSrc(src)}
      priority={priority}
      loading={loading}
      sizes={sizes}
    />
  )
}

/** Factual alt-text helper for call sites: "{brand} {model}". */
export { productImageAlt }
