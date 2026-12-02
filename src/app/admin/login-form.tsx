"use client"

import { useActionState } from "react"
import { Button } from "@/components/ui/button"
import { login, logout } from "./actions"

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, null)

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-sm items-center px-4">
      <div className="w-full border border-border bg-card">
        <div className="border-b border-border px-5 py-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
            Admin / Restricted
          </p>
        </div>
        <div className="px-5 py-6">
          <h1 className="font-serif text-2xl text-foreground">Admin access</h1>
          <p className="mt-1 text-sm text-muted">Enter the admin API key to continue.</p>
          <form action={formAction} className="mt-5 flex flex-col gap-3">
            <label htmlFor="admin-key" className="data-label">
              API key
            </label>
            <input
              id="admin-key"
              name="key"
              type="password"
              placeholder="API key"
              required
              autoFocus
              className="h-10 rounded-sm border border-border bg-paper px-3 text-sm text-foreground focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
            {state?.error && (
              <p className="text-xs text-accent-danger">{state.error}</p>
            )}
            <Button type="submit" disabled={pending} className="mt-1">
              {pending ? "Checking…" : "Sign in"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}

export function LogoutButton() {
  return (
    <form action={logout}>
      <button
        type="submit"
        className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted underline underline-offset-2 transition-colors hover:text-foreground"
      >
        Sign out
      </button>
    </form>
  )
}
