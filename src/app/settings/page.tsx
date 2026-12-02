import type { Metadata } from "next"
import { getRegionFromCookies } from "@/lib/region"
import { getCatalogStats } from "@/lib/catalog-stats"
import { SCORING_VERSION_V3 } from "@/lib/recommend/v3/types"
import { SettingsPanel } from "@/components/settings/settings-panel"

export const metadata: Metadata = {
  title: "Settings - SpecWise",
  description:
    "Device-local preferences for SpecWise: region and currency, appearance, motion, and your saved data.",
  robots: { index: false, follow: false },
}

export default async function SettingsPage() {
  const [region, stats] = await Promise.all([getRegionFromCookies(), getCatalogStats()])

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <p className="kicker mb-4">Settings / Device-local</p>
      <h1 className="text-heading text-foreground">Preferences</h1>
      <p className="lede mt-4">
        These preferences stay on this device. Region and currency, appearance,
        motion, and the data you have saved.
      </p>
      <div className="mt-8">
        <SettingsPanel region={region} engineVersion={SCORING_VERSION_V3} stats={stats} />
      </div>
    </div>
  )
}
