import type { Metadata } from "next"
import { cookies } from "next/headers"
import Link from "next/link"
import { prisma } from "@/lib/prisma"
import type { Prisma } from "@/generated/prisma/client"
import { REGIONS, getRegion, normalizeRegion } from "@/lib/regions"
import { pickBestOffer } from "@/lib/catalog-cache"
import { formatPrice } from "@/lib/utils"
import { clampPage, parsePageParam } from "@/lib/catalog-page"
import { buttonVariants } from "@/components/ui/button"
import { ToggleStatusButton } from "./toggle-button"
import { LoginForm, LogoutButton } from "./login-form"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Manage catalog — SpecWise", robots: { index: false, follow: false } }
const PAGE_SIZE = 25
interface AdminPageProps { searchParams: Promise<{ region?: string; q?: string; status?: string; page?: string }> }

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const cookieStore = await cookies()
  if (!process.env.ADMIN_API_KEY || cookieStore.get("admin_key")?.value !== process.env.ADMIN_API_KEY) return <LoginForm />
  const params = await searchParams
  const region = normalizeRegion(params.region) ?? "US"
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : ""
  const status = params.status === "active" || params.status === "archived" || params.status === "draft" ? params.status : undefined
  const where: Prisma.LaptopWhereInput = {
    ...(status ? { status } : {}),
    ...(query ? { OR: [{ brand: { contains: query, mode: "insensitive" as const } }, { model: { contains: query, mode: "insensitive" as const } }] } : {}),
  }
  let total = 0
  let currentPage = 1
  let error = ""
  let rows: Array<{ id: string; brand: string; model: string; os: string; cpuFamily: string; ramAmount: number; storageAmount: number; status: string; prices: Array<{ price: number; currency: string; inStock: boolean; validUntil: Date | null }> }> = []
  try {
    total = await prisma.laptop.count({ where })
    currentPage = clampPage(parsePageParam(params.page), total, PAGE_SIZE)
    rows = await prisma.laptop.findMany({
      where, skip: (currentPage - 1) * PAGE_SIZE, take: PAGE_SIZE,
      include: { prices: { where: { region }, select: { price: true, currency: true, inStock: true, validUntil: true }, orderBy: { price: "asc" } } },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    })
  } catch {
    error = "The catalog could not be loaded. Your changes have not been affected."
  }
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  function pageHref(page: number) {
    const search = new URLSearchParams({ region, page: String(page) })
    if (query) search.set("q", query)
    if (status) search.set("status", status)
    return "/admin?" + search
  }
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <p className="kicker mb-4">Catalog workspace</p>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-6">
        <div><h1 className="text-heading">Manage the catalog</h1><p className="mt-4 text-base text-muted">Keep laptop details accurate and control what appears on SpecWise.</p></div>
        <div className="flex items-center gap-5"><LogoutButton /><Link href="/admin/laptops/new" className={buttonVariants()}>Add laptop</Link></div>
      </header>
      <form action="/admin" method="GET" className="mb-6 grid items-end gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_11rem_auto]">
        <label className="text-sm font-medium">Search catalog<input type="search" name="q" defaultValue={query} placeholder="Brand or model" maxLength={100} className="mt-2 min-h-12 w-full rounded-xl border border-border bg-background px-4 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
        <label className="text-sm font-medium">Pricing region<select name="region" defaultValue={region} className="mt-2 min-h-12 w-full rounded-xl border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{REGIONS.map(r => <option key={r.code} value={r.code}>{r.label}</option>)}</select></label>
        <label className="text-sm font-medium">Publication status<select name="status" defaultValue={status} className="mt-2 min-h-12 w-full rounded-xl border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><option value="">All statuses</option><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></select></label>
        <button type="submit" className={buttonVariants({ variant: "outline", size: "lg" })}>Apply filters</button>
      </form>
      {error ? <div role="alert" className="rounded-2xl border border-accent-danger/30 bg-card p-6"><h2 className="text-lg font-semibold">Catalog unavailable</h2><p className="mt-2 text-sm text-muted">{error}</p><Link href={pageHref(currentPage)} className="mt-3 inline-flex min-h-11 items-center font-medium text-accent">Try again →</Link></div> : <>
        <p role="status" className="mb-4 text-sm text-muted">{total ? "Showing " + ((currentPage - 1) * PAGE_SIZE + 1) + "–" + Math.min(currentPage * PAGE_SIZE, total) + " of " + total + " laptops" : "No laptops match these filters"} · prices for {getRegion(region).label}</p>
        {rows.length ? <div role="region" aria-label="Manage laptop catalog, horizontally scrollable" tabIndex={0} className="overflow-x-auto rounded-2xl border border-border bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption className="sr-only">Laptop details, regional prices, publication status and edit actions</caption>
            <thead className="bg-background"><tr>{["Laptop", "Regional price", "Configuration", "Status", "Actions"].map(label => <th key={label} scope="col" className="border-b border-border px-5 py-4 font-medium text-muted">{label}</th>)}</tr></thead>
            <tbody>{rows.map(laptop => { const { best, stale } = pickBestOffer(laptop.prices); return <tr key={laptop.id} className="border-b border-border last:border-0 hover:bg-background/60">
              <th scope="row" className="px-5 py-5 font-normal"><p className="font-semibold">{laptop.brand} {laptop.model}</p><p className="mt-1 text-xs text-muted">{laptop.os}</p></th>
              <td className="whitespace-nowrap px-5 py-5">{best ? <><span>{formatPrice(best.price, best.currency)}</span><p className={"mt-1 text-xs " + (stale ? "text-accent-warning" : "text-muted")}>{stale ? "Last known price · verify availability" : "Current listed offer"}</p></> : <span className="text-muted">Price unavailable</span>}</td>
              <td className="px-5 py-5"><p>{laptop.cpuFamily}</p><p className="mt-1 text-xs text-muted">{laptop.ramAmount} GB memory · {laptop.storageAmount} GB storage</p></td>
              <td className="px-5 py-5"><ToggleStatusButton id={laptop.id} status={laptop.status} /></td>
              <td className="px-5 py-5"><Link href={"/admin/laptops/" + encodeURIComponent(laptop.id) + "/edit"} aria-label={"Edit " + laptop.brand + " " + laptop.model} className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">Edit laptop</Link></td>
            </tr>})}</tbody>
          </table>
        </div> : <div className="rounded-2xl border border-border bg-card px-6 py-14 text-center"><h2 className="text-xl font-semibold">Nothing here yet</h2><p className="mt-3 text-sm text-muted">Try a different search or clear the publication filter.</p><Link href={"/admin?region=" + region} className="mt-4 inline-flex min-h-11 items-center font-medium text-accent">Clear filters →</Link></div>}
        {pages > 1 && <nav aria-label="Catalog management pages" className="mt-6 flex flex-wrap items-center justify-between gap-4">{currentPage > 1 ? <Link href={pageHref(currentPage - 1)} rel="prev" className={buttonVariants({ variant: "outline" })}>← Previous</Link> : <span />}<span className="text-sm text-muted">Page {currentPage} of {pages}</span>{currentPage < pages ? <Link href={pageHref(currentPage + 1)} rel="next" className={buttonVariants({ variant: "outline" })}>Next →</Link> : <span />}</nav>}
      </>}
    </div>
  )
}
