/**
 * pg-connection-string v3 warns when `sslmode` is one of the legacy aliases
 * (prefer | require | verify-ca): those currently behave like verify-full, and
 * will change meaning in pg v9. `uselibpqcompat=true` keeps the current libpq
 * behaviour explicitly, without changing the connection's TLS semantics.
 *
 * Applied once per pool so every entry point (app, seed, scripts) shares it.
 */
export function normalizeDatabaseUrl(raw: string | undefined): string | undefined {
  if (!raw) return raw
  if (!/[?&]sslmode=(prefer|require|verify-ca)(&|$)/i.test(raw)) return raw
  if (/[?&]uselibpqcompat=/i.test(raw)) return raw
  return `${raw}${raw.includes("?") ? "&" : "?"}uselibpqcompat=true`
}
