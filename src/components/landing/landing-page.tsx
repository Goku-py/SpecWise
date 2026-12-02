import { WorkloadProvider } from "./workload-context"
import { Hero } from "./hero"
import { ResultAnatomy } from "./result-anatomy"
import { HowItWorks } from "./how-it-works"
import { Trust } from "./trust"
import { FinalCta } from "./final-cta"

interface LandingPageProps {
  stats: { laptopCount: number; priceCount: number; regionCount: number }
  regionCode: string
  currency: string
}

/** Server component orchestrator for the landing page. */
export function LandingPage({ stats, regionCode, currency }: LandingPageProps) {
  return (
    <WorkloadProvider>
      <Hero
        machineCount={stats.laptopCount}
        priceCount={stats.priceCount}
        regionCount={stats.regionCount}
        region={regionCode}
        currency={currency}
      />
      <ResultAnatomy />
      <HowItWorks />
      <Trust
        laptopCount={stats.laptopCount}
        priceCount={stats.priceCount}
        regionCount={stats.regionCount}
      />
      <FinalCta />
    </WorkloadProvider>
  )
}
