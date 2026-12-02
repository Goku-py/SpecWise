import type { Metadata } from "next"
import { getRegionFromCookies } from "@/lib/region"
import { getCatalogStats } from "@/lib/catalog-stats"
import { LandingPage } from "@/components/landing/landing-page"

export const metadata: Metadata = {
  alternates: { canonical: "/" },
}

export default async function HomePage() {
  const [stats, region] = await Promise.all([getCatalogStats(), getRegionFromCookies()])

  return (
    <LandingPage
      stats={stats}
      regionCode={region.code}
      currency={region.currency}
    />
  )
}
