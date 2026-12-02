/**
 * ?step= parsing for the quiz URL mirror. Pure so it can be unit-tested
 * without a DOM; anything outside 0..max (or non-integer) means "no step".
 */
export function parseStepParam(raw: string | null, max: number): number | null {
  if (raw == null || raw.trim() === "") return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= max ? n : null;
}

/** Build the in-place `?step=` URL while preserving every other param. */
export function urlWithStep(href: string, step: number): string {
  const url = new URL(href);
  if (step === 0) url.searchParams.delete("step");
  else url.searchParams.set("step", String(step));
  return url.toString();
}
