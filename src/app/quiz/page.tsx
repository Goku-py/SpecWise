import type { Metadata } from "next"
import dynamic from "next/dynamic"
import { getRegionFromCookies } from "@/lib/region"
import { parseV3ShareParams, type QuizSearchParams } from "@/lib/share"

export const metadata: Metadata = {
  title: "Find your laptop — SpecWise",
  description:
    "A few simple questions, one at a time. Find a laptop that fits your everyday needs, budget and priorities, with clear reasons for every match.",
  alternates: { canonical: "/quiz" },
}

// v3: V3Quiz (CanonicalProfile → POST /api/quiz v3 → /results).
const V3Quiz = dynamic(
  () => import("@/components/quiz/V3Quiz").then(m => m.V3Quiz),
  {
    loading: QuizLoading,
  }
)

function QuizLoading() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <div className="mb-8">
        <div className="mb-2 flex items-center justify-between">
          <div className="h-3 w-24 animate-pulse rounded bg-card-hover" />
          <div className="h-3 w-16 animate-pulse rounded bg-card-hover" />
        </div>
        <div className="h-2 w-full animate-pulse rounded bg-card-hover" />
      </div>
      <div className="space-y-6">
        <div className="h-8 w-2/3 animate-pulse rounded bg-card-hover" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-card-hover" />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-card" />
          ))}
        </div>
      </div>
    </div>
  )
}

export default async function QuizPage({
  searchParams,
}: {
  searchParams: Promise<QuizSearchParams>
}) {
  const region = await getRegionFromCookies()
  const params = await searchParams
  // Legacy share params (?workload=…) parse as null → empty quiz (fail safe).
  const sharedProfile = parseV3ShareParams(params)
  return <V3Quiz region={region.code} sharedProfile={sharedProfile} />
}
