import { cookies } from "next/headers"
import { notFound, redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { laptopToFormValues } from "@/lib/laptop-fields"
import { LaptopForm } from "../../laptop-form"
import Link from "next/link"
import type { Metadata } from "next"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Edit laptop — SpecWise", robots: { index: false, follow: false } }

export default async function EditLaptopPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const c = await cookies()
  // Without a configured key, `undefined === undefined` would authenticate
  // every visitor; require the key first.
  if (
    !process.env.ADMIN_API_KEY ||
    c.get("admin_key")?.value !== process.env.ADMIN_API_KEY
  ) {
    redirect("/admin")
  }

  const { id } = await params
  const laptop = await prisma.laptop.findUnique({ where: { id } })
  if (!laptop) notFound()

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
      <Link href="/admin" className="mb-6 inline-flex min-h-11 items-center text-sm font-medium text-muted hover:text-accent">← Back to catalog management</Link>
      <p className="kicker mb-3">Admin / Edit</p>
      <h1 className="mb-2 text-heading">
        Edit {laptop.brand} {laptop.model}
      </h1>
      <p className="mb-8 mt-4 text-base leading-relaxed text-muted">
        Keep specifications accurate for this configuration. Updating the brand or model
        also updates its public page address.
      </p>
      <LaptopForm mode="edit" id={laptop.id} initialValues={laptopToFormValues(laptop)} />
    </div>
  )
}
