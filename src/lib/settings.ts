/**
 * Device-local user settings (Phase 4).
 *
 * Contract:
 * - One plain JSON object under `specwise-settings`:
 *   `{ schemaVersion: 1, reduceMotion: boolean }`.
 * - Reads are total: missing, corrupt, legacy or foreign-shaped values fall
 *   back to DEFAULT_SETTINGS. Nothing here ever throws.
 * - The v2 envelope in `src/lib/storage.ts` is deliberately NOT used: these
 *   are UI preferences (like the theme), not server-revalidated quiz data,
 *   and the pre-paint script below must read the same shape with no imports.
 * - No `window` access at import time; all storage flows through an
 *   injectable backend so unit tests run in Node.
 */
import { defaultBackend, type StorageBackend } from "./storage"

export const SETTINGS_STORAGE_KEY = "specwise-settings" as const
export const SETTINGS_VERSION = 1 as const

export interface UserSettings {
  schemaVersion: typeof SETTINGS_VERSION
  reduceMotion: boolean
}

export const DEFAULT_SETTINGS: Readonly<UserSettings> = Object.freeze({
  schemaVersion: SETTINGS_VERSION,
  reduceMotion: false,
})

function isPlainObject(u: unknown): u is Record<string, unknown> {
  return typeof u === "object" && u !== null && !Array.isArray(u)
}

/** Strict shape check. Unknown extra keys are ignored; anything else is null. */
export function parseSettings(u: unknown): UserSettings | null {
  if (!isPlainObject(u)) return null
  if (u.schemaVersion !== SETTINGS_VERSION) return null
  if (typeof u.reduceMotion !== "boolean") return null
  return { schemaVersion: SETTINGS_VERSION, reduceMotion: u.reduceMotion }
}

/** Stored settings, or defaults when absent/corrupt/unreadable. */
export function readSettings(backend: StorageBackend | null = defaultBackend()): UserSettings {
  if (!backend) return { ...DEFAULT_SETTINGS }
  let raw: string | null
  try {
    raw = backend.getItem(SETTINGS_STORAGE_KEY)
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
  if (raw == null) return { ...DEFAULT_SETTINGS }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
  return parseSettings(parsed) ?? { ...DEFAULT_SETTINGS }
}

export function writeSettings(
  settings: UserSettings,
  backend: StorageBackend | null = defaultBackend()
): boolean {
  if (!backend) return false
  try {
    backend.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: SETTINGS_VERSION,
        reduceMotion: settings.reduceMotion,
      })
    )
    return true
  } catch {
    // Quota / private-mode failures must never break the UI.
    return false
  }
}

export function clearSettings(backend: StorageBackend | null = defaultBackend()): boolean {
  if (!backend) return false
  try {
    backend.removeItem(SETTINGS_STORAGE_KEY)
    return true
  } catch {
    // Absence is handled by readers.
    return false
  }
}

/** Confirm removal before the interface claims that device data was deleted. */
export function clearSavedData(
  keys: readonly string[],
  backend: StorageBackend | null = defaultBackend(),
): boolean {
  if (!backend) return false
  let cleared = true
  for (const key of keys) {
    try {
      backend.removeItem(key)
      if (backend.getItem(key) !== null) cleared = false
    } catch {
      cleared = false
    }
  }
  return cleared
}

// ── Data export ────────────────────────────────────────────────────────────

/** Every SpecWise localStorage key shares this prefix. */
export const EXPORT_KEY_PREFIX = "specwise-"

export interface ExportPayload {
  exportedAt: string
  schemaVersion: typeof SETTINGS_VERSION
  data: Record<string, string>
}

/**
 * Pure export payload: keeps only SpecWise keys and stamps provenance.
 * `exportedAt` is passed in so the caller owns the clock.
 */
export function buildExportPayload(
  entries: Iterable<readonly [string, string]>,
  exportedAt: string
): ExportPayload {
  const data: Record<string, string> = {}
  for (const [key, value] of entries) {
    if (key.startsWith(EXPORT_KEY_PREFIX)) data[key] = value
  }
  return { exportedAt, schemaVersion: SETTINGS_VERSION, data }
}

/**
 * Pre-paint motion attribute: mirrors readSettings with zero imports so the
 * inline script can apply the stored preference before first paint. Only sets
 * the attribute when enabled; absence means normal motion.
 */
export const MOTION_ATTRIBUTE_SCRIPT = `(function(){try{var s=window.localStorage.getItem(${JSON.stringify(SETTINGS_STORAGE_KEY)});if(!s)return;var p=JSON.parse(s);if(p&&p.schemaVersion===1&&p.reduceMotion===true){document.documentElement.setAttribute("data-reduce-motion","true")}}catch(e){}})();`
