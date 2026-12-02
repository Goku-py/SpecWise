export const CATALOG_PAGE_SIZE = 24

/** 1-based page from a URL param; anything invalid, fractional or < 1 becomes 1. */
export function parsePageParam(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (!value) return 1
  const n = Number(value)
  return Number.isInteger(n) && n >= 1 ? n : 1
}

export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize))
}

/** Clamp a requested page to the real page range after the total is known. */
export function clampPage(page: number, total: number, pageSize: number): number {
  return Math.min(Math.max(page, 1), pageCount(total, pageSize))
}

/** 1-based inclusive row range for a page, clamped to the real rows. */
export function pageRange(
  page: number,
  pageSize: number,
  total: number
): { start: number; end: number } {
  if (total <= 0) return { start: 0, end: 0 }
  const last = pageCount(total, pageSize)
  const start = (Math.min(Math.max(page, 1), last) - 1) * pageSize + 1
  return { start, end: Math.min(start + pageSize - 1, total) }
}
