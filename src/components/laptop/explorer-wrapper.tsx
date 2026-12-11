"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import type { LaptopDetail } from "@/lib/types"

// Loaded only after the visitor asks for it: three.js + the exploded scene are
// the heaviest asset on the site and not needed to read the specs.
const ExplorerSection = dynamic(() => import("./explorer-section"), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse border border-border bg-card" />,
})

/** Opt-in hardware explorer. The specs are already readable without the canvas. */
export function ExplorerWrapper({ laptop }: { laptop: LaptopDetail }) {
  const [open, setOpen] = useState(false)

  if (!open) {
    return (
      <div className="rounded-[8px] border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-muted">
              Interactive exploded view
            </p>
            <p className="mt-1 text-sm text-muted">
              Inspect each hardware layer against its real specs.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex min-h-11 items-center rounded-[8px] border border-border-strong px-4 text-sm font-medium text-foreground transition-colors hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Open 3D explorer
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-[8px] border border-border bg-card p-4 sm:p-5">
      <button type="button" onClick={() => setOpen(false)} className="mb-4 inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">Close explorer</button>
      <ExplorerSection laptop={laptop} />
    </div>
  )
}
