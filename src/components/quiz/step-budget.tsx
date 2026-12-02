/** Q2 — region (write-through to the site region) and budget range. */
"use client";

import { useRouter } from "next/navigation";
import { useV3QuizStore } from "@/store/useV3QuizStore";
import { setClientRegion } from "@/lib/region-store";
import { REGIONS } from "@/lib/regions";

export function StepBudget({ budgetError }: { budgetError: string | null }) {
  const router = useRouter();
  const store = useV3QuizStore();
  const { profile } = store;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="mb-2 text-title text-foreground">What&apos;s your budget?</h2>
        <p className="mb-2 text-sm leading-relaxed text-muted">Prices shown in your region&apos;s currency.</p>
        <p className="text-xs leading-relaxed text-muted">
          We filter to laptops inside your range. If nothing fits, the maximum widens in two small steps, and the review screen tells you first.
        </p>
      </div>
      <fieldset>
        <legend className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Region</legend>
        <select
          aria-label="Region"
          value={profile.region}
          onChange={(e) => {
            store.setRegion(e.target.value)
            // Write-through: quiz region is also the site region —
            // persist the cookie + notify the header picker instantly.
            void setClientRegion(e.target.value).then((ok) => {
              if (ok) router.refresh()
            })
          }}
          className="mt-3 h-10 rounded-sm border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {REGIONS.map((r) => (
            <option key={r.code} value={r.code}>{r.flag} {r.label} ({r.currency})</option>
          ))}
        </select>
      </fieldset>
      <fieldset>
        <legend className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Budget ({profile.currency})</legend>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">Min</span>
            <input
              type="number" min={0} inputMode="numeric" aria-label="Minimum budget"
              value={profile.budget.min ?? ""}
              onChange={(e) => store.setBudget(e.target.value === "" ? null : Number(e.target.value), profile.budget.max, profile.budget.noMax)}
              className="h-11 w-full rounded-sm border border-border bg-card px-3 text-sm tabular-nums text-foreground focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">Max</span>
            <input
              type="number" min={0} inputMode="numeric" aria-label="Maximum budget" disabled={profile.budget.noMax}
              value={profile.budget.max ?? ""}
              onChange={(e) => store.setBudget(profile.budget.min, e.target.value === "" ? null : Number(e.target.value), false)}
              className="h-11 w-full rounded-sm border border-border bg-card px-3 text-sm tabular-nums text-foreground focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-40"
            />
          </label>
        </div>
        <label className="mt-3 flex min-h-10 items-center gap-2 text-xs text-muted">
          <input
            type="checkbox" checked={profile.budget.noMax}
            onChange={(e) => store.setBudget(profile.budget.min, profile.budget.max, e.target.checked)}
            className="size-4 accent-accent"
          />
          No maximum
        </label>
        {budgetError && (
          <p role="alert" aria-live="assertive" className="mt-3 border border-accent-danger/40 bg-card px-3 py-2 text-sm text-accent-danger">{budgetError}</p>
        )}
      </fieldset>
    </div>
  );
}
