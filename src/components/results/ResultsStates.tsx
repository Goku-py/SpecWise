"use client"

import Link from "next/link"
import { removeStored, StorageKey } from "@/lib/storage"
import { buttonVariants } from "@/components/ui/button"
import { QUIZ_DRAFT_KEY } from "@/lib/quiz-flow"

/** Static-first loading skeleton (mirrors the quiz loading pattern). */
export function LoadingSkeleton() {
  return (
    <div className="mx-auto max-w-[88rem] px-4 py-12 sm:px-6 lg:px-8" aria-busy="true">
      <div className="mb-8">
        <div className="mb-4 h-2.5 w-28 animate-pulse rounded-sm bg-card-hover" />
        <div className="h-12 w-1/3 animate-pulse rounded-sm bg-card-hover" />
        <div className="mt-3 h-3 w-1/4 animate-pulse rounded-sm bg-card-hover" />
      </div>
      <div className="mb-6 h-72 animate-pulse rounded-sm bg-card" />
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="h-40 animate-pulse rounded-sm bg-card" />
        ))}
      </div>
    </div>
  )
}

/** Shared empty/error state shell: ruled panel, mono index, one action. */
function StatePanel({
  index,
  title,
  children,
  action,
}: {
  index: string
  title: string
  children: React.ReactNode
  action: React.ReactNode
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
      <div className="overflow-hidden rounded-[10px] border border-border bg-card">
        <div className="border-b border-border px-6 py-3">
          <p className="text-sm font-medium text-accent">{index}</p>
        </div>
        <div className="px-6 py-8">
          <h1 className="text-3xl text-foreground">{title}</h1>
          <div className="mt-4 max-w-lg text-base leading-relaxed text-muted">{children}</div>
          <div className="mt-6">{action}</div>
        </div>
      </div>
    </div>
  )
}

/** Catalog returned nothing. Copy stays awaitingUser-aware. */
export function NoResults({ awaitingUser, notes = [] }: { awaitingUser: boolean; notes?: string[] }) {
  return (
    <StatePanel
      index="No matches / 00"
      title={awaitingUser ? "Let’s adjust your must-haves" : "Let’s try a different brief"}
      action={
        <Link href="/quiz" className={buttonVariants()}>
          Edit my requirements
        </Link>
      }
    >
      {awaitingUser ? (
        <p>
          No available laptop meets all of your must-haves. Your required operating
          system, condition and minimum budget have been kept. Review a requirement
          to see a new shortlist.
        </p>
      ) : (
        <p>Try adjusting your criteria or broadening the budget.</p>
      )}
      {awaitingUser && notes.length > 0 && <ul className="mt-4 list-disc space-y-2 pl-5 text-sm">{notes.map((note, i) => <li key={i}>{note}</li>)}</ul>}
    </StatePanel>
  )
}

/** No saved results blob at all — explained, with a link (never a silent bounce). */
export function MissingProfile() {
  return (
    <StatePanel
      index="No saved brief / 00"
      title="Nothing to match yet"
      action={
        <Link href="/quiz" className={buttonVariants()}>
          Start the match
        </Link>
      }
    >
      <p>
        Answer a few questions and we will turn your workload into hardware
        requirements and a ranked short list.
      </p>
    </StatePanel>
  )
}

/** Saved results failed validation — explained, with a link back. */
export function InvalidResult() {
  return (
    <StatePanel
      index="Unreadable brief / 00"
      title="These results could not be shown"
      action={
        <Link href="/quiz" className={buttonVariants()}>
          Retake the match
        </Link>
      }
    >
      <p>
        Your saved recommendations are incomplete or from an older engine. Retake
        the match to get fresh results.
      </p>
    </StatePanel>
  )
}

/** Stored answers drifted from stored results. */
export function StaleNotice() {
  return (
    <div role="status" className="mb-6 border border-accent-warning/40 bg-card px-4 py-3">
      <p className="text-sm font-medium text-accent-warning">
        Answers changed
      </p>
      <p className="mt-1 text-sm text-foreground">
        Your answers changed since these results were generated.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href="/quiz" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          See current answers
        </Link>
        <Link
          href="/quiz"
          onClick={() => {
            removeStored(StorageKey.V3Results)
            removeStored(StorageKey.V3Profile)
            removeStored(StorageKey.Binding)
            removeStored(QUIZ_DRAFT_KEY)
          }}
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          Start over
        </Link>
      </div>
    </div>
  )
}

/** Catalog unavailable (empty, not awaiting user input, no relaxation applied). */
export function EmptyCatalog() {
  return (
    <StatePanel
      index="Catalog unavailable / 00"
      title="No laptops available right now"
      action={
        <Link href="/quiz" className={buttonVariants({ variant: "outline" })}>
          Return to match
        </Link>
      }
    >
      <p>The catalog is temporarily unavailable. Please try again in a moment.</p>
    </StatePanel>
  )
}
