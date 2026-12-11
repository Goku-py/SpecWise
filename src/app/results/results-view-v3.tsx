"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { compareHref } from "@/lib/compare-select"
import { readValidated, validateV3Profile, validateV3Results } from "@/lib/storage"
import { CanonicalProfileSchema } from "@/lib/recommend/v3/validate"
import type {
  CanonicalProfile,
  RecommendationDTO,
} from "@/lib/recommend/v3/types"
import {
  asRecommendationDTO,
  bindingStatus,
  topItem,
} from "@/lib/results-presentation"
import { bindingStateFor, readBinding } from "@/lib/result-binding"
import { ResultsHero } from "@/components/results/ResultsHero"
import { WhyThisOne } from "@/components/results/WhyThisOne"
import { Tradeoffs } from "@/components/results/Tradeoffs"
import { WhyAbove } from "@/components/results/WhyAbove"
import { MoreOptions } from "@/components/results/MoreOptions"
import { ConfidenceDetails } from "@/components/results/ConfidenceDetails"
import { MatchingLedger } from "@/components/results/MatchingLedger"
import { Contradictions } from "@/components/results/Contradictions"
import { ResultsActions } from "@/components/results/ResultsActions"
import {
  EmptyCatalog,
  InvalidResult,
  LoadingSkeleton,
  MissingProfile,
  NoResults,
  StaleNotice,
} from "@/components/results/ResultsStates"

/**
 * ResultsViewV3 — renders the frozen v3 RecommendationDTO as returned by the
 * server. No client-side scoring or re-ranking; engine order is never
 * re-sorted and scores are display-only.
 */
export function ResultsViewV3() {
  const [dto, setDto] = useState<RecommendationDTO | null>(null)
  const [profile, setProfile] = useState<CanonicalProfile | null>(null)
  const [binding, setBinding] = useState<"ok" | "stale" | "unbound">("unbound")
  const [loading, setLoading] = useState(true)
  const [invalid, setInvalid] = useState(false)

  useEffect(() => {
    const stored = readValidated("specwise-v3-results", validateV3Results)
    if (!stored) {
      // Distinguish "nothing saved" (raw key absent) from "saved but invalid".
      let raw: string | null = null
      try {
        raw = window.localStorage.getItem("specwise-v3-results")
      } catch {
        raw = null
      }
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is client-only; read must happen after mount
      setInvalid(raw != null)
      setLoading(false)
      return
    }
    const parsed = asRecommendationDTO(stored)
    if (!parsed) {
      setInvalid(true)
      setLoading(false)
      return
    }
    setDto(parsed)

    // Profile is advisory only: it drives binding status + the share-link
    // builder. Schema-invalid profile → unbound, results still render.
    const storedProfile = readValidated("specwise-v3-profile", validateV3Profile)
    const schemaParsed = storedProfile
      ? CanonicalProfileSchema.safeParse(storedProfile)
      : null
    setProfile(schemaParsed && schemaParsed.success ? schemaParsed.data : null)
    // Phase 5 binding: fingerprint of the stored profile vs the binding
    // written for the EXACT profile POSTed. No binding (pre-Phase-5
    // results) keeps the legacy region-drift behavior; stale reuses the
    // same StaleNotice — never a dead end.
    const fpState = bindingStateFor(storedProfile, readBinding())
    if (fpState === "unbound") setBinding(bindingStatus(parsed, storedProfile))
    else setBinding(fpState === "bound" ? "ok" : "stale")
    setLoading(false)
  }, [])

  if (loading) return <LoadingSkeleton />
  if (!dto) return invalid ? <InvalidResult /> : <MissingProfile />
  // Older saved DTOs can contain the retired fallback's ineligible products.
  // Never render those as matches, regardless of whether items were persisted.
  if (dto.exhausted || dto.awaitingUser) return <NoResults awaitingUser notes={dto.notes} />

  if (dto.items.length === 0) {
    if (!dto.relaxed) return <EmptyCatalog />
    return <NoResults awaitingUser={false} />
  }

  const top = topItem(dto)
  if (!top) return <EmptyCatalog />
  const second = dto.items.length > 1 ? dto.items[1] : null
  const budget = binding === "stale" ? null : (profile?.budget ?? null)

  return (
    <div className="animate-fade-in mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="mb-12 sm:mb-16">
        <Link
          href="/quiz"
          className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted hover:text-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Refine answers
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-6 pb-8">
          <div>
            <p className="kicker mb-5">The hardware field guide / Your matches</p>
            <h1 className="max-w-4xl text-[clamp(3rem,7vw,6rem)] leading-[0.98] tracking-[-0.055em] text-foreground">A shortlist <span className="font-display italic font-normal">that makes sense.</span></h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">Start with your best match, then see what the alternatives offer. Every pick comes with its reasons and trade-offs.</p>
          </div>
          <p className="text-sm text-muted">
            {dto.items.length} laptop{dto.items.length > 1 ? "s" : ""} · {dto.region} ·{" "}
            {dto.currency}
          </p>
        </div>
        <p role="status" className="sr-only">
          {dto.items.length} matches loaded, ranked by workload fit, requirements fit and value.
        </p>
      </div>

      {binding === "stale" && <StaleNotice />}

      <ResultsHero item={top} rank={1} total={dto.items.length} budget={budget} />

      <div className="mt-16 sm:mt-24"><MoreOptions items={dto.items} budget={budget} /></div>
      {dto.items.length > 1 && <div className="mt-6 flex justify-center"><Link href={compareHref(dto.items.slice(0, 3).map(item => item.laptopId))} className={buttonVariants({ variant: "outline", size: "lg" })}>Compare your top {Math.min(dto.items.length, 3)} matches</Link></div>}

      <details className="mt-16 border-y border-border py-6 sm:py-8">
        <summary className="cursor-pointer text-lg font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Go deeper into your best match</summary>
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div>
            <div className="mb-5 flex items-baseline justify-between gap-3 border-b border-border pb-3">
              <h2 className="font-serif text-2xl text-foreground">The reasoning</h2>
            </div>
            <div className="space-y-6">
              <WhyThisOne item={top} />
              <Tradeoffs item={top} />
              <WhyAbove top={top} second={second} />
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <h2 className="text-sm font-semibold text-muted">
            How we matched you
          </h2>
          <ConfidenceDetails item={top} />
          <MatchingLedger relaxed={dto.relaxed} ledger={dto.relaxationLedger} />
          <Contradictions items={dto.contradictions} />
          <p className="text-xs leading-relaxed text-muted">
            Scores describe fit within this shortlist. Price gaps and missing
            specifications can reduce confidence in a recommendation.
          </p>
        </div>
      </div>
      </details>

      <div className="mt-8 border-t border-border pt-6">
        <ResultsActions profile={profile} />
      </div>
    </div>
  )
}
