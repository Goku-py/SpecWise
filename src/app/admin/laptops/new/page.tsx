import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { LaptopForm } from "../laptop-form"

export const dynamic = "force-dynamic"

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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <p className="kicker mb-3">Admin / New</p>
      <h1 className="mb-2 text-heading">Add laptop</h1>
      <p className="mb-6 text-sm text-muted">
        Slug is auto-generated from brand-model-variant. Prices can be added later via
        the import endpoint.
      </p>
      <LaptopForm mode="create" />
    </div>
  )
}
