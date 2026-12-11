import { describe, expect, it } from "vitest"
import {
  DEFAULT_SETTINGS,
  EXPORT_KEY_PREFIX,
  MOTION_ATTRIBUTE_SCRIPT,
  SETTINGS_STORAGE_KEY,
  SETTINGS_VERSION,
  buildExportPayload,
  clearSettings,
  clearSavedData,
  parseSettings,
  readSettings,
  writeSettings,
} from "@/lib/settings"
import type { StorageBackend } from "@/lib/storage"

function createBackend(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial))
  const backend: StorageBackend = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value)
    },
    removeItem: (key) => {
      store.delete(key)
    },
  }
  return { backend, store }
}

describe("clearSavedData", () => {
  it("removes only the requested values and verifies that they are gone", () => {
    const { backend, store } = createBackend({ draft: "answers", results: "matches", theme: "dark" })
    expect(clearSavedData(["draft", "results"], backend)).toBe(true)
    expect([...store.entries()]).toEqual([["theme", "dark"]])
  })
  it("reports blocked and silently ignored removals without claiming success", () => {
    expect(clearSavedData(["draft"], null)).toBe(false)
    const { backend } = createBackend({ draft: "answers" })
    expect(clearSavedData(["draft"], { ...backend, removeItem() {} })).toBe(false)
    expect(clearSavedData(["draft"], { ...backend, removeItem() { throw new Error("blocked") } })).toBe(false)
  })
})

describe("readSettings", () => {
  it("returns defaults when storage is absent or empty", () => {
    expect(readSettings(null)).toEqual(DEFAULT_SETTINGS)
    const { backend } = createBackend()
    expect(readSettings(backend)).toEqual(DEFAULT_SETTINGS)
  })

  it("returns defaults for corrupt JSON", () => {
    const { backend } = createBackend({ [SETTINGS_STORAGE_KEY]: "{not json" })
    expect(readSettings(backend)).toEqual(DEFAULT_SETTINGS)
  })

  it("returns defaults for invalid shapes", () => {
    const invalid: unknown[] = [
      [],
      "dark",
      42,
      null,
      { reduceMotion: true },
      { schemaVersion: 2, reduceMotion: true },
      { schemaVersion: 1 },
      { schemaVersion: 1, reduceMotion: "yes" },
    ]
    for (const value of invalid) {
      const { backend } = createBackend({ [SETTINGS_STORAGE_KEY]: JSON.stringify(value) })
      expect(readSettings(backend)).toEqual(DEFAULT_SETTINGS)
    }
  })

  it("reads valid settings", () => {
    const { backend } = createBackend({
      [SETTINGS_STORAGE_KEY]: JSON.stringify({ schemaVersion: 1, reduceMotion: true }),
    })
    expect(readSettings(backend)).toEqual({ schemaVersion: 1, reduceMotion: true })
  })

  it("never throws when the backend throws", () => {
    const throwing: StorageBackend = {
      getItem: () => {
        throw new Error("denied")
      },
      setItem: () => {
        throw new Error("denied")
      },
      removeItem: () => {
        throw new Error("denied")
      },
    }
    expect(readSettings(throwing)).toEqual(DEFAULT_SETTINGS)
    expect(() => writeSettings({ schemaVersion: 1, reduceMotion: true }, throwing)).not.toThrow()
    expect(() => clearSettings(throwing)).not.toThrow()
  })
})

describe("parseSettings", () => {
  it("returns null for non-objects and unsupported versions", () => {
    expect(parseSettings(null)).toBeNull()
    expect(parseSettings([])).toBeNull()
    expect(parseSettings({ schemaVersion: 2, reduceMotion: false })).toBeNull()
  })

  it("normalizes and drops unknown keys", () => {
    expect(parseSettings({ schemaVersion: 1, reduceMotion: false, extra: "x" })).toEqual({
      schemaVersion: 1,
      reduceMotion: false,
    })
  })
})

describe("writeSettings / clearSettings", () => {
  it("round-trips a setting", () => {
    const { backend } = createBackend()
    writeSettings({ schemaVersion: SETTINGS_VERSION, reduceMotion: true }, backend)
    expect(readSettings(backend).reduceMotion).toBe(true)
  })

  it("writes plain versioned JSON", () => {
    const { backend, store } = createBackend()
    writeSettings({ schemaVersion: SETTINGS_VERSION, reduceMotion: false }, backend)
    expect(JSON.parse(store.get(SETTINGS_STORAGE_KEY) ?? "null")).toEqual({
      schemaVersion: SETTINGS_VERSION,
      reduceMotion: false,
    })
  })

  it("clears back to defaults", () => {
    const { backend, store } = createBackend()
    writeSettings({ schemaVersion: SETTINGS_VERSION, reduceMotion: true }, backend)
    clearSettings(backend)
    expect(store.has(SETTINGS_STORAGE_KEY)).toBe(false)
    expect(readSettings(backend)).toEqual(DEFAULT_SETTINGS)
  })
})

describe("buildExportPayload", () => {
  it("keeps only SpecWise keys and stamps the export", () => {
    const payload = buildExportPayload(
      [
        ["specwise-theme", "dark"],
        ["specwise-settings", '{"schemaVersion":1,"reduceMotion":true}'],
        ["unrelated", "nope"],
      ],
      "2026-12-01T10:00:00.000Z"
    )
    expect(payload.exportedAt).toBe("2026-12-01T10:00:00.000Z")
    expect(payload.schemaVersion).toBe(SETTINGS_VERSION)
    expect(payload.data).toEqual({
      "specwise-theme": "dark",
      "specwise-settings": '{"schemaVersion":1,"reduceMotion":true}',
    })
  })

  it("returns an empty data map when nothing matches", () => {
    expect(buildExportPayload([["other", "1"]], "2026-12-01T10:00:00.000Z").data).toEqual({})
    expect(EXPORT_KEY_PREFIX).toBe("specwise-")
  })
})

describe("MOTION_ATTRIBUTE_SCRIPT", () => {
  it("reads the settings key and only enables the attribute for reduceMotion", () => {
    expect(MOTION_ATTRIBUTE_SCRIPT).toContain(SETTINGS_STORAGE_KEY)
    expect(MOTION_ATTRIBUTE_SCRIPT).toContain('data-reduce-motion')
  })
})
