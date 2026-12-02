"use client";

import { useSyncExternalStore } from "react";
import { readSettings } from "@/lib/settings";

const QUERY = "(prefers-reduced-motion: reduce)";

/** Same-tab signal from the settings panel; cross-tab uses the storage event. */
export const MOTION_EVENT = "specwise:motion-change";

/**
 * Single source of truth for reduced motion: the in-app setting (attribute or
 * stored preference) OR the OS media query. JS animations must use this hook,
 * not matchMedia directly, or the settings toggle silently does nothing.
 */
function isReduced(): boolean {
  if (
    typeof document !== "undefined" &&
    document.documentElement.dataset.reduceMotion === "true"
  ) {
    return true;
  }
  try {
    if (readSettings().reduceMotion) return true;
  } catch {
    // Storage can be unavailable; fall through to the OS preference.
  }
  return (
    typeof window !== "undefined" && window.matchMedia(QUERY).matches
  );
}

function subscribe(onStoreChange: () => void): () => void {
  const mq = window.matchMedia(QUERY);
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-reduce-motion"],
  });
  mq.addEventListener("change", onStoreChange);
  window.addEventListener(MOTION_EVENT, onStoreChange);
  return () => {
    observer.disconnect();
    mq.removeEventListener("change", onStoreChange);
    window.removeEventListener(MOTION_EVENT, onStoreChange);
  };
}

/**
 * Detects reduced motion from the in-app setting or the OS preference.
 * SSR snapshot is `false`; the client store corrects on hydration.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, isReduced, () => false);
}
