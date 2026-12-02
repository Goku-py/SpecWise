"use client"

import { useEffect, useRef, useSyncExternalStore } from "react"
import { readSettings } from "@/lib/settings"
import { MOTION_EVENT } from "@/hooks/use-reduced-motion"

// Same-tab writes don't fire "storage" events, so the settings panel notifies
// subscribers explicitly after persisting a change.
const listeners = new Set<() => void>()

export function notifyMotionChanged(): void {
  listeners.forEach((l) => l())
  // JS animations read the shared hook; tell it immediately (same tab).
  window.dispatchEvent(new Event(MOTION_EVENT))
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange)
  window.addEventListener("storage", onChange)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener("storage", onChange)
  }
}

function getSnapshot(): boolean {
  return readSettings().reduceMotion
}

/** Stored reduce-motion preference (false until mounted — SSR-safe). */
export function useReduceMotionSetting(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}

/**
 * Applies the stored motion preference to <html data-reduce-motion> on every
 * page. Mounted once in the root layout; the pre-paint script in
 * `src/lib/settings.ts` covers the first frame.
 */
export function MotionPreference() {
  const reduceMotion = useReduceMotionSetting()
  const applied = useRef(false)

  useEffect(() => {
    // The pre-paint script already set "true" when stored; do not overwrite it
    // with "false" during the hydration correction.
    if (!applied.current) {
      applied.current = true
      if (reduceMotion) {
        document.documentElement.setAttribute("data-reduce-motion", "true")
      }
      return
    }
    document.documentElement.setAttribute("data-reduce-motion", String(reduceMotion))
  }, [reduceMotion])

  return null
}
