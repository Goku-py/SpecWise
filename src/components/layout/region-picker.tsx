"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { CURRENCIES, cn } from "@/lib/utils"
import { REGIONS, type RegionConfig } from "@/lib/regions"
import { useClientRegion, setClientRegion } from "@/lib/region-store"

/**
 * Region selector. The displayed region comes from the client region store
 * (server-rendered value until hydration, live value afterwards), so desktop
 * and mobile instances stay in sync and every price on the page updates the
 * moment a region is picked.
 *
 * Geo-detection is handled server-side by src/middleware.ts (x-vercel-ip-country
 * header) — the old client-side ipapi.co fetch was blocked by the CSP and
 * silently fell back to US on every device that had no cookie.
 */
export function RegionPicker({
  currentRegion,
  placement = "bottom",
}: {
  currentRegion: RegionConfig
  placement?: "top" | "bottom"
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [focusedIndex, setFocusedIndex] = useState(-1)
  const [error, setError] = useState("")
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Pre-hydration: server prop. Post-hydration: live store value (cookie).
  const selected = useClientRegion(currentRegion)
  const currency = CURRENCIES.find(c => (c.countries as readonly string[]).includes(selected.code))

  async function select(code: string) {
    setOpen(false)
    setError("")
    triggerRef.current?.focus()
    // Optimistic: every subscriber (pickers, detail pricing) re-renders now.
    const ok = await setClientRegion(code)
    // Only refresh server data once the cookie write is confirmed.
    if (ok) router.refresh()
    else setError("Region could not be saved. Please try again.")
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      setOpen(false)
      triggerRef.current?.focus()
      return
    }
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault()
      setOpen(true)
      setFocusedIndex(e.key === "ArrowDown" ? 0 : REGIONS.length - 1)
      return
    }
    if (open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault()
      setFocusedIndex(prev =>
        e.key === "ArrowDown"
          ? prev < REGIONS.length - 1 ? prev + 1 : 0
          : prev > 0 ? prev - 1 : REGIONS.length - 1
      )
    }
  }

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    // delay attaching so the toggle click itself doesn't trigger close
    const id = requestAnimationFrame(() => document.addEventListener("click", handler))
    return () => {
      cancelAnimationFrame(id)
      document.removeEventListener("click", handler)
    }
  }, [open])

  useEffect(() => {
    if (!open || focusedIndex < 0) return
    const el = listRef.current?.querySelector<HTMLButtonElement>(`[data-index="${focusedIndex}"]`)
    el?.focus()
  }, [open, focusedIndex])

  return (
    <div className="relative" ref={containerRef} onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => { setOpen(!open); setFocusedIndex(-1); setError("") }}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="Select region"
        className="flex min-h-11 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm text-muted transition-colors hover:bg-card-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <span aria-hidden="true">{selected.flag}</span>
        <span>{selected.code}</span>
        {currency && <span className="text-text-tertiary">({currency.symbol})</span>}
      </button>
      {open && (
        <div
          ref={listRef}
          role="listbox"
          aria-label="Available regions"
          className={cn(
            "absolute right-0 z-50 w-52 rounded-2xl border border-border bg-card p-2 shadow-[var(--shadow-elev-2)]",
            placement === "top" ? "bottom-full mb-1" : "top-full mt-1"
          )}
        >
          {REGIONS.map((r, i) => (
            <button
              key={r.code}
              type="button"
              role="option"
              aria-selected={selected.code === r.code}
              tabIndex={-1}
              data-index={i}
              onClick={() => void select(r.code)}
              className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                selected.code === r.code
                  ? "bg-secondary text-accent"
                  : "text-muted hover:bg-card-hover hover:text-foreground"
              }`}
            >
              <span aria-hidden="true">{r.flag}</span>
              <span>{r.label}</span>
              <span className="ml-auto font-mono text-xs text-text-tertiary">{r.currency}</span>
            </button>
          ))}
        </div>
      )}
      {error && <p role="alert" className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-border bg-card p-3 text-sm text-accent-danger shadow-lg">{error}</p>}
    </div>
  )
}
