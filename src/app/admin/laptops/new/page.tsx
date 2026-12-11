import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { LaptopForm } from "../laptop-form"
import Link from "next/link"
import type { Metadata } from "next"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Add laptop — SpecWise", robots: { index: false, follow: false } }

export default async function NewLaptopPage() {
  const c = await cookies()
  // Without a configured key, `undefined === undefined` would authenticate
  // every visitor; require the key first.
  if (
    !process.env.ADMIN_API_KEY ||
    c.get("admin_key")?.value !== process.env.ADMIN_API_KEY
  ) {
    redirect("/admin")
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
      <Link href="/admin" className="mb-6 inline-flex min-h-11 items-center text-sm font-medium text-muted hover:text-accent">← Back to catalog management</Link>
      <p className="kicker mb-3">Admin / New</p>
      <h1 className="mb-2 text-heading">Add laptop</h1>
      <p className="mb-8 mt-4 text-base leading-relaxed text-muted">
        Add a verified configuration. Its page address is generated automatically;
        regional prices can be imported after creation.
      </p>
      <LaptopForm mode="create" />
    </div>
  )
}
