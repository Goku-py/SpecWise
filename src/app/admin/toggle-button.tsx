"use client"

import { useTransition, useState } from "react"
import { toggleLaptopStatus } from "./actions"

interface ToggleStatusButtonProps {
  id: string
  status: string
}

export function ToggleStatusButton({ id, status }: ToggleStatusButtonProps) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState("")
  const active = status === "active"

  return (
    <div>
      <button
        disabled={pending}
        onClick={() => startTransition(async () => {
          setError("")
          const result = await toggleLaptopStatus(id, status)
          if (!result.ok) setError(result.error ?? "Failed")
        })}
        aria-label={`${active ? "Archive" : "Publish"} laptop ${id}`}
        title={active ? "Archive this listing" : "Publish this listing"}
        className={`min-h-11 rounded-full border px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          active
            ? "border-accent/40 bg-secondary text-accent"
            : "border-border bg-card text-muted"
        }`}
      >
        {pending ? "Updating…" : active ? "Active" : status === "draft" ? "Draft" : "Archived"}
      </button>
      {error && <p role="alert" className="mt-1 text-sm text-accent-danger">{error}</p>}
    </div>
  )
}
