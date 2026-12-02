"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { Menu, X } from "lucide-react"
import { Wordmark } from "@/components/brand/logo"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { RegionPicker } from "./region-picker"
import { AppearanceSwitcher } from "@/components/theme/appearance-switcher"
import type { RegionConfig } from "@/lib/regions"

interface NavItem {
  href: string
  label: string
  index: string
}

const NAV_ITEMS: readonly NavItem[] = [
  { href: "/quiz", label: "Match", index: "01" },
  { href: "/laptops", label: "Catalog", index: "02" },
  { href: "/compare", label: "Compare", index: "03" },
  { href: "/methodology", label: "Method", index: "04" },
]

export function HeaderClient({ region }: { region: RegionConfig }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [compact, setCompact] = useState(false)
  const pathname = usePathname()
  const toggleRef = useRef<HTMLButtonElement>(null)
  const menuFirstLinkRef = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    function onScroll() {
      setCompact(window.scrollY > 8)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false)
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen) return
    const toggleEl = toggleRef.current
    menuFirstLinkRef.current?.focus()
    return () => toggleEl?.focus()
  }, [menuOpen])

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-md transition-[height] duration-150",
        compact && "bg-background"
      )}
    >
      <div
        className="mx-auto flex max-w-[88rem] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8"
        style={{
          height: compact ? "3.5rem" : "4.25rem",
          transition: "height 150ms cubic-bezier(0.2,0,0,1)",
        }}
      >
        <Link
          href="/"
          className="flex min-h-11 items-center text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Wordmark />
        </Link>

        <nav aria-label="Primary" className="hidden items-stretch self-stretch lg:flex">
          {NAV_ITEMS.map(({ href, label }) => {
            const active = isActive(href)
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex items-center border-b-2 px-3 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors xl:px-4",
                  active
                    ? "border-accent text-foreground"
                    : "border-transparent text-muted hover:border-border-strong hover:text-foreground"
                )}
              >
                {label}
              </Link>
            )
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <AppearanceSwitcher />
          <RegionPicker currentRegion={region} />
          {pathname !== "/quiz" && (
            <Link href="/quiz" className={cn(buttonVariants({ size: "sm" }), "ml-1")}>
              Start the match
            </Link>
          )}
        </div>

        <button
          ref={toggleRef}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          className="inline-flex size-11 items-center justify-center rounded-sm border border-border text-foreground transition-colors hover:bg-card-hover lg:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile menu — inert when closed keeps links out of tab order */}
      <div
        id="mobile-menu"
        inert={!menuOpen}
        aria-hidden={!menuOpen}
        className={cn(
          "border-t border-border bg-background transition-[max-height,opacity] duration-200 ease-out lg:hidden",
          menuOpen
            ? "max-h-[42rem] opacity-100 overflow-visible"
            : "max-h-0 opacity-0 overflow-hidden"
        )}
      >
        <div className="px-4 pb-6 pt-4" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 1.5rem)" }}>
          <nav aria-label="Mobile navigation" className="flex flex-col">
            {NAV_ITEMS.map(({ href, label }, i) => {
              const active = isActive(href)
              return (
                <Link
                  key={href}
                  href={href}
                  ref={i === 0 ? menuFirstLinkRef : undefined}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-12 items-center gap-3 border-b border-border py-3 text-base transition-colors",
                    active ? "text-accent" : "text-foreground hover:text-accent"
                  )}
                >
                  <span className={active ? "font-medium" : ""}>{label}</span>
                  <span className="ml-auto font-mono text-xs text-text-tertiary">↗</span>
                </Link>
              )
            })}
          </nav>

          <div className="mt-4 flex flex-col gap-3">
            <div className="flex min-h-11 items-center justify-between gap-3 border border-border px-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Region</span>
              <RegionPicker currentRegion={region} placement="top" />
            </div>
            <div className="flex min-h-11 items-center justify-between gap-3 border border-border px-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Appearance</span>
              <AppearanceSwitcher />
            </div>
            <Link
              href="/settings"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-11 items-center font-mono text-[10px] uppercase tracking-[0.14em] text-muted hover:text-foreground"
            >
              Settings ↗
            </Link>
          </div>

          <Link
            href="/quiz"
            onClick={() => setMenuOpen(false)}
            className={cn(buttonVariants({ size: "md", className: "mt-4 w-full min-h-11" }))}
          >
            Start the match
          </Link>
        </div>
      </div>
    </header>
  )
}
