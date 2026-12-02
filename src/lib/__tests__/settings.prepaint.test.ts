/**
 * The pre-paint motion script must agree with `readSettings` exactly: a
 * mismatch means the first frame animates while the UI says reduced motion.
 * Runs the real script in a tiny fake DOM; no jsdom dependency.
 */
import { describe, expect, it } from "vitest";
import {
  MOTION_ATTRIBUTE_SCRIPT,
  clearSettings,
  readSettings,
  writeSettings,
} from "@/lib/settings";
import type { StorageBackend } from "@/lib/storage";

function runScript(stored: string | null): boolean {
  const attrs: Record<string, string> = {};
  const documentElement = {
    setAttribute(key: string, value: string) {
      attrs[key] = value;
    },
    removeAttribute(key: string) {
      delete attrs[key];
    },
  };
  const fakeWindow = { localStorage: { getItem: () => stored } };
  new Function("window", "document", MOTION_ATTRIBUTE_SCRIPT)(
    fakeWindow,
    { documentElement },
  );
  return attrs["data-reduce-motion"] === "true";
}

function readerSays(stored: string | null): boolean {
  const backend: StorageBackend = {
    getItem: () => stored,
    setItem: () => {},
    removeItem: () => {},
  };
  return readSettings(backend).reduceMotion;
}

describe("MOTION_ATTRIBUTE_SCRIPT parity with readSettings", () => {
  const cases: (string | null)[] = [
    null,
    "",
    "not json",
    JSON.stringify({ schemaVersion: 1, reduceMotion: true }),
    JSON.stringify({ schemaVersion: 1, reduceMotion: false }),
    JSON.stringify({ schemaVersion: 2, reduceMotion: true }),
    JSON.stringify({ schemaVersion: 1, reduceMotion: "true" }),
    "true",
  ];

  it.each(cases)("agrees for %s", (stored) => {
    expect(runScript(stored)).toBe(readerSays(stored));
  });
});

describe("settings writes report failure", () => {
  it("writeSettings returns false when storage throws", () => {
    const backend: StorageBackend = {
      getItem: () => null,
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {},
    };
    expect(
      writeSettings({ schemaVersion: 1, reduceMotion: true }, backend),
    ).toBe(false);
  });

  it("clearSettings returns false when storage throws", () => {
    const backend: StorageBackend = {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(clearSettings(backend)).toBe(false);
  });
});
