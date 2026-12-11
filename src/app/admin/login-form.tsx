"use client"

import { useActionState } from "react"
import { Button } from "@/components/ui/button"
import { login, logout } from "./actions"

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, null)

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-md items-center px-4 py-12">
      <div className="w-full overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className="border-b border-border px-5 py-3">
          <p className="text-sm font-medium text-accent">
            Admin / Restricted
          </p>
        </div>
        <div className="px-6 py-8 sm:px-8">
          <h1 className="text-3xl text-foreground">Welcome back.</h1>
          <p className="mt-4 text-base leading-relaxed text-muted">Sign in to manage laptop details and publication.</p>
          <form action={formAction} className="mt-5 flex flex-col gap-3">
            <label htmlFor="admin-key" className="text-sm font-medium">
              Admin API key
            </label>
            <input
              id="admin-key"
              name="key"
              type="password"
              placeholder="Enter your access key"
              required
              autoComplete="current-password"
              aria-invalid={Boolean(state?.error)}
              aria-describedby={state?.error ? "login-error" : undefined}
              className="min-h-12 rounded-xl border border-border bg-background px-4 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {state?.error && (
              <p id="login-error" role="alert" className="text-sm text-accent-danger">{state.error}</p>
            )}
            <Button type="submit" disabled={pending} size="lg" className="mt-2">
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
        className="inline-flex min-h-11 items-center text-sm font-medium text-muted underline underline-offset-4 transition-colors hover:text-foreground"
      >
        Sign out
      </button>
    </form>
  )
}
