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
        className={`rounded-sm border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] ${
          active
            ? "border-accent/40 bg-secondary text-accent"
            : "border-border bg-card text-muted"
        }`}
      >
        {pending ? "..." : active ? "Active" : "Archived"}
      </button>
      {error && <p className="mt-1 text-xs text-accent-danger">{error}</p>}
    </div>
  )
}
