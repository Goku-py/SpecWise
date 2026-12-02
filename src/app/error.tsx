"use client"

import { buttonVariants } from "@/components/ui/button"

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  console.error(error)

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-20">
      <div className="mx-auto max-w-lg border border-border bg-card px-6 py-8">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent-danger">
          Interrupted / 500
        </p>
        <h1 className="mt-3 font-serif text-3xl text-foreground">Something went wrong</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          An unexpected error occurred. Your saved answers are untouched; try the
          step again.
        </p>
        <button onClick={reset} className={buttonVariants({ className: "mt-6" })}>
          Try again
        </button>
      </div>
    </div>
  )
}
