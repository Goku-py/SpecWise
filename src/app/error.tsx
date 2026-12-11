"use client"

import { buttonVariants } from "@/components/ui/button"

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  console.error(error)

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-20">
      <div role="alert" className="mx-auto max-w-lg rounded-3xl border border-border bg-card px-8 py-10 shadow-[var(--shadow-elev-2)]">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent-danger">
          Interrupted / 500
        </p>
        <h1 className="mt-3 font-serif text-3xl text-foreground">Something went wrong</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          We couldn’t load this part of SpecWise. Please try again in a moment.
        </p>
        <button onClick={reset} className={buttonVariants({ className: "mt-6" })}>
          Try again
        </button>
      </div>
    </div>
  )
}
