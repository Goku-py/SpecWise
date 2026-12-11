"use client"
import { QUIZ_DRAFT_KEY } from "@/lib/quiz-flow"


import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Download, RotateCcw, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { AppearanceSwitcher } from "@/components/theme/appearance-switcher"
import { resetThemePreference } from "@/components/theme/theme-provider"
import { cn } from "@/lib/utils"
import { REGIONS, type RegionConfig } from "@/lib/regions"
import { setClientRegion, useClientRegion } from "@/lib/region-store"
import { StorageKey } from "@/lib/storage"
import { useV3QuizStore } from "@/store/useV3QuizStore"
import {
  SETTINGS_VERSION,
  buildExportPayload,
  clearSettings,
  clearSavedData,
  writeSettings,
} from "@/lib/settings"
import type { CatalogStats } from "@/lib/catalog-stats"
import { notifyMotionChanged, useReduceMotionSetting } from "./motion-preference"

/** Everything the quiz/results flow persists locally (preferences excluded). */
const CLEAR_KEYS = [
  StorageKey.V3Results,
  StorageKey.V3Profile,
  StorageKey.Binding,
  StorageKey.Results,
  QUIZ_DRAFT_KEY,
  "specwise-answers",
] as const

interface SettingsPanelProps {
  region: RegionConfig
  engineVersion: string
  stats: CatalogStats
}

const legendClass = "font-serif text-xl text-foreground"
const noteClass = "mt-2 text-sm leading-relaxed text-muted"

export function SettingsPanel({ region: serverRegion, engineVersion, stats }: SettingsPanelProps) {
  const router = useRouter()
  const region = useClientRegion(serverRegion)
  const reduceMotion = useReduceMotionSetting()
  const statsUnavailable = stats.laptopCount === 0
  const [status, setStatus] = useState("")
  const [confirmingClear, setConfirmingClear] = useState(false)
  const clearButtonRef = useRef<HTMLButtonElement>(null)

  function changeRegion(code: string) {
    void (async () => {
      const ok = await setClientRegion(code)
      if (!ok) {
        setStatus("Region change failed - the cookie was not saved. Try again.")
        return
      }
      router.refresh()
      setStatus(`Region set to ${code}. Prices now show in the matching currency.`)
    })()
  }

  function toggleMotion() {
    const next = !reduceMotion
    const saved = writeSettings({ schemaVersion: SETTINGS_VERSION, reduceMotion: next })
    notifyMotionChanged()
    setStatus(
      saved
        ? `Reduced motion ${next ? "on" : "off"}.`
        : "Couldn't save - this browser blocked local storage.",
    )
  }

  function exportData() {
    try {
      const store = window.localStorage
      const entries: [string, string][] = []
      for (let i = 0; i < store.length; i++) {
        const key = store.key(i)
        if (!key) continue
        const value = store.getItem(key)
        if (value != null) entries.push([key, value])
      }
      const payload = buildExportPayload(entries, new Date().toISOString())
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement("a")
      anchor.href = url
      anchor.download = `specwise-data-${payload.exportedAt.slice(0, 10)}.json`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      // Revoke after the browser has started the download (Safari/Firefox).
      setTimeout(() => URL.revokeObjectURL(url), 0)
      setStatus(`Exported ${Object.keys(payload.data).length} saved values as JSON.`)
    } catch {
      setStatus("Export failed — this browser blocked local storage.")
    }
  }

  function requestClear() {
    setConfirmingClear(true)
    setStatus("Press confirm to delete your saved quiz and results.")
  }

  function confirmClear() {
    const cleared = clearSavedData(CLEAR_KEYS)
    if (!cleared) {
      setStatus("Some saved data could not be removed. Check this browser’s storage permissions and try again.")
      return
    }
    useV3QuizStore.getState().reset()
    setConfirmingClear(false)
    setStatus("Saved quiz and results removed from this browser.")
  }

  function cancelClear() {
    setConfirmingClear(false)
    setStatus("Nothing deleted.")
    requestAnimationFrame(() => clearButtonRef.current?.focus())
  }

  function resetPreferences() {
    const cleared = clearSettings()
    resetThemePreference()
    notifyMotionChanged()
    setStatus(
      cleared
        ? "Appearance and motion reset to defaults. Region and saved quiz data are untouched."
        : "Couldn't reset - this browser blocked local storage.",
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <fieldset className="min-w-0">
          <legend className={legendClass}>Region &amp; currency</legend>
          <p className={noteClass}>
            Sets the prices you see. Stored in a cookie so server-rendered pages match.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {REGIONS.map((r) => (
              <label key={r.code} className="cursor-pointer">
                <input
                  type="radio"
                  name="region"
                  value={r.code}
                  checked={region.code === r.code}
                  onChange={() => changeRegion(r.code)}
                  className="peer sr-only"
                />
                <span
                  className={cn(
                    "flex min-h-11 items-center gap-2 rounded-sm border border-border bg-card px-3 py-2 text-sm transition-colors",
                    "text-muted hover:border-border-strong hover:text-foreground",
                    "peer-checked:border-accent peer-checked:bg-secondary peer-checked:text-foreground",
                    "peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-background"
                  )}
                >
                  <span aria-hidden="true">{r.flag}</span>
                  <span className="flex-1">{r.label}</span>
                  <span className="font-mono text-xs text-muted">{r.currency}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </Card>

      <Card>
        <fieldset className="min-w-0">
          <legend className={legendClass}>Appearance</legend>
          <p className={noteClass}>Light, dark, or follow your system setting.</p>
          <div className="mt-3">
            <AppearanceSwitcher />
          </div>
        </fieldset>
      </Card>

      <Card>
        <fieldset className="min-w-0">
          <legend className={legendClass}>Motion</legend>
          <div className="mt-3 flex items-start justify-between gap-4">
            <div>
              <label
                id="reduce-motion-label"
                htmlFor="reduce-motion"
                className="text-sm font-medium text-foreground"
              >
                Reduce motion
              </label>
              <p id="reduce-motion-note" className={noteClass}>
                Turns off animations and smooth scrolling. Your system reduced-motion
                setting is respected by default.
              </p>
            </div>
            <button
              id="reduce-motion"
              type="button"
              role="switch"
              aria-checked={reduceMotion}
              aria-labelledby="reduce-motion-label"
              aria-describedby="reduce-motion-note"
              onClick={toggleMotion}
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 items-center rounded-sm border border-border transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                reduceMotion ? "bg-accent" : "bg-secondary"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "inline-block size-4 rounded-sm transition-transform",
                  reduceMotion ? "translate-x-6 bg-[var(--on-signal)]" : "translate-x-1 bg-outline"
                )}
              />
            </button>
          </div>
        </fieldset>
      </Card>

      <Card>
        <fieldset className="min-w-0">
          <legend className={legendClass}>Data &amp; privacy</legend>

          <div className="mt-3 space-y-4">
            <div>
              <p className="text-sm font-medium text-foreground">Export my data</p>
              <p className={noteClass}>
                Downloads a JSON file with every value SpecWise saved in local storage.
              </p>
              <Button variant="outline" size="sm" className="mt-2" onClick={exportData}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Export my data
              </Button>
            </div>

            <div>
              <p className="text-sm font-medium text-foreground">Clear saved quiz and results</p>
              <p className={noteClass}>
                Removes your saved quiz answers, recommendation results, and the link
                between them. Your preferences are kept.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  ref={clearButtonRef}
                  variant={confirmingClear ? "danger" : "outline"}
                  size="sm"
                  onClick={confirmingClear ? confirmClear : requestClear}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  {confirmingClear ? "Confirm delete" : "Clear saved quiz and results"}
                </Button>
                {confirmingClear && (
                  <Button variant="ghost" size="sm" onClick={cancelClear}>
                    Cancel
                  </Button>
                )}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-foreground">Reset appearance and motion</p>
              <p className={noteClass}>
                Removes your saved appearance and motion preferences. Region and saved
                quiz data are untouched.
              </p>
              <Button variant="outline" size="sm" className="mt-2" onClick={resetPreferences}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset appearance and motion
              </Button>
            </div>
          </div>
        </fieldset>
      </Card>

      <Card>
        <section aria-labelledby="about-settings-heading">
          <h2 id="about-settings-heading" className={legendClass}>
            About
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted">Engine</dt>
              <dd className="font-mono text-foreground">{engineVersion}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Laptops</dt>
              <dd className="font-mono text-foreground">
                {statsUnavailable ? "—" : stats.laptopCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Prices tracked</dt>
              <dd className="font-mono text-foreground">
                {statsUnavailable ? "—" : stats.priceCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Regions</dt>
              <dd className="font-mono text-foreground">
                {statsUnavailable ? "—" : stats.regionCount}
              </dd>
            </div>
          </dl>
          {statsUnavailable && (
            <p className={noteClass}>Catalog counts unavailable right now.</p>
          )}
          <p className={noteClass}>No account, no email, no server-side profile.</p>
        </section>
      </Card>

      <p role="status" aria-live="polite" className="min-h-5 text-xs text-muted">
        {status}
      </p>
    </div>
  )
}
