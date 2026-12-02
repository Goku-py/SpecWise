/**
 * Single source of truth for the public site origin.
 *
 * A localhost origin in a deployed build poisons canonicals, the sitemap and
 * JSON-LD, so deployment platforms (Vercel / CI) fail loudly instead of
 * shipping it. Local production builds only warn, so `npm run build` still
 * works without a configured origin.
 */
export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL
  // Preview deployments have no stable public origin; their own deployment URL
  // is a better canonical than a hard failure.
  const preview =
    process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : undefined
  const candidate = configured || preview
  const isLocal =
    !candidate || /\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(candidate)
  const deploying =
    process.env.VERCEL === "1" ||
    process.env.CI === "true" ||
    process.env.CI === "1"

  if (process.env.NODE_ENV === "production" && isLocal) {
    const message = `NEXT_PUBLIC_APP_URL must be a real origin in production (got ${candidate ?? "unset"})`
    if (deploying) throw new Error(message)
    console.warn(`[site-url] ${message}; using ${candidate ?? "http://localhost:3000"}`)
  }

  return candidate ?? "http://localhost:3000"
}
