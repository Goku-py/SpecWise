import { cookies } from "next/headers"
import Link from "next/link"
import { prisma } from "@/lib/prisma"
import { REGIONS } from "@/lib/regions"
import { buttonVariants } from "@/components/ui/button"
import { ToggleStatusButton } from "./toggle-button"
import { LoginForm, LogoutButton } from "./login-form"

export const dynamic = "force-dynamic"

interface LaptopRow {
  id: string
  brand: string
  model: string
  price: number
  currency: string
  region: string
  os: string
  cpuFamily: string
  ramAmount: number
  storageAmount: number
  status: string
}

interface AdminPageProps {
  searchParams: Promise<{ region?: string }>
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const c = await cookies()
  // Require a configured key: without it, `undefined === undefined` would
  // authenticate every visitor.
  const authed =
    Boolean(process.env.ADMIN_API_KEY) &&
    c.get("admin_key")?.value === process.env.ADMIN_API_KEY

  if (!authed) return <LoginForm />

  const params = await searchParams
  const region = params.region || "US"

  let rows: LaptopRow[] = []
  let total = 0
  let error = ""

  try {
    const [laptops, laptopCount] = await Promise.all([
      prisma.laptop.findMany({
        include: {
          prices: {
            where: { region },
            select: { region: true, currency: true, price: true },
            orderBy: { price: "asc" },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.laptop.count(),
    ])

    rows = laptops.map(l => {
      const best = l.prices[0]
      return {
        id: l.id,
        brand: l.brand,
        model: l.model,
        price: best?.price ?? 0,
        currency: best?.currency ?? "USD",
        region: best?.region ?? region,
        os: l.os,
        cpuFamily: l.cpuFamily,
        ramAmount: l.ramAmount,
        storageAmount: l.storageAmount,
        status: l.status,
      }
    })
    total = laptopCount
  } catch (e) {
    error = "Failed to load laptops"
    console.error("Admin page fetch error:", e)
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="border border-accent-danger/40 bg-card px-6 py-5 text-sm text-accent-danger">
          {error}
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[88rem] px-4 py-10 sm:px-6 lg:px-8">
      <p className="kicker mb-3">Admin / Catalog</p>
      <div className="mb-8 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-heading text-foreground">Laptop catalog</h1>
            <LogoutButton />
          </div>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
            {total} laptops · {region}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/laptops/new"
            className={buttonVariants({ variant: "primary", size: "sm" })}
          >
            Add laptop
          </Link>
          <form action="/admin" method="GET" className="flex items-center gap-2">
          <label htmlFor="region" className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">Region</label>
          <select
            id="region"
            name="region"
            defaultValue={region}
            className="h-9 rounded-sm border border-border bg-card px-2.5 text-sm text-foreground focus-visible:border-accent focus-visible:outline-none"
          >
            {REGIONS.map(r => (
              <option key={r.code} value={r.code}>
                {r.flag} {r.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Apply
          </button>
          </form>
        </div>
      </div>

      <div className="overflow-x-auto border border-border">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-card">
              {["Brand", "Model", "Price", "Currency", "Region", "OS", "CPU", "RAM", "Storage", "Status", ""].map((label, i) => (
                <th
                  key={label || i}
                  className="whitespace-nowrap px-4 py-3 font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-muted"
                  aria-label={label || "Actions"}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(l => (
              <tr key={l.id} className="border-b border-border transition-colors last:border-b-0 hover:bg-card-hover">
                <td className="whitespace-nowrap px-4 py-3 font-medium text-foreground">{l.brand}</td>
                <td className="whitespace-nowrap px-4 py-3 text-foreground">{l.model}</td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-foreground">{l.price.toLocaleString()}</td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted">{l.currency}</td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted">{l.region}</td>
                <td className="whitespace-nowrap px-4 py-3 text-foreground">{l.os}</td>
                <td className="whitespace-nowrap px-4 py-3 text-foreground">{l.cpuFamily}</td>
                <td className="whitespace-nowrap px-4 py-3 text-foreground">{l.ramAmount} GB</td>
                <td className="whitespace-nowrap px-4 py-3 text-foreground">{l.storageAmount} GB</td>
                <td className="whitespace-nowrap px-4 py-3">
                  <ToggleStatusButton id={l.id} status={l.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <Link
                    href={`/admin/laptops/${encodeURIComponent(l.id)}/edit`}
                    className="font-mono text-[10px] uppercase tracking-[0.08em] text-accent transition-colors hover:text-accent-hover"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
