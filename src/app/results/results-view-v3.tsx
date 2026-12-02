"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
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

  if (dto.items.length === 0) {
    if (dto.awaitingUser) return <NoResults awaitingUser />
    if (!dto.relaxed) return <EmptyCatalog />
    return <NoResults awaitingUser={false} />
  }

  const top = topItem(dto)
  if (!top) return <EmptyCatalog />
  const second = dto.items.length > 1 ? dto.items[1] : null
  const budget = binding === "stale" ? null : (profile?.budget ?? null)

  return (
    <div className="mx-auto max-w-[88rem] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mb-8">
        <Link
          href="/quiz"
          className="link-rule link-rule-hover mb-5 inline-flex min-h-9 items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Refine answers
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <div>
            <p className="kicker mb-3">Your matches</p>
            <h1 className="text-heading text-foreground">The short list.</h1>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            {dto.items.length} laptop{dto.items.length > 1 ? "s" : ""} · {dto.region} ·{" "}
            {dto.currency}
          </p>
        </div>
        <p role="status" className="sr-only">
          {dto.items.length} matches loaded, ranked by workload fit, requirements fit and value.
        </p>
      </div>

      {binding === "stale" && <StaleNotice />}

      {dto.exhausted && (
        <div role="status" className="mb-6 border border-accent-warning/40 bg-card px-4 py-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent-warning">
            No exact matches
          </p>
          <p className="mt-1 text-sm text-foreground">
            No exact matches for your must-have requirements. Showing the closest
            options — adjust a hard requirement to see exact matches.
          </p>
          {dto.awaitingUser && (
            <p className="mt-1 text-xs text-muted">
              Your OS, condition, or minimum-budget requirement was kept as-is. The
              engine never relaxes those automatically.
            </p>
          )}
        </div>
      )}

      <ResultsHero item={top} rank={1} total={dto.items.length} budget={budget} />

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="border border-border bg-card p-5 sm:p-6">
            <div className="mb-5 flex items-baseline justify-between gap-3 border-b border-border pb-3">
              <h2 className="font-serif text-2xl text-foreground">The reasoning</h2>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-text-tertiary">
                Engine order
              </span>
            </div>
            <div className="space-y-6">
              <WhyThisOne item={top} />
              <Tradeoffs item={top} />
              <WhyAbove top={top} second={second} />
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            How we matched you
          </h2>
          <ConfidenceDetails item={top} />
          <MatchingLedger relaxed={dto.relaxed} ledger={dto.relaxationLedger} />
          <Contradictions items={dto.contradictions} />
          <p className="text-xs leading-relaxed text-muted">
            Scores are relative to this result set. The engine never re-ranks on the
            client, and nothing here is adjusted for commission.
          </p>
        </div>
      </div>

      <div className="mt-8">
        <MoreOptions items={dto.items} budget={budget} />
      </div>

      <div className="mt-8 border-t border-border pt-6">
        <ResultsActions profile={profile} />
      </div>
    </div>
  )
}
