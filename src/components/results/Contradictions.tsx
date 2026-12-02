"use client"

/**
 * Engine contradiction notes, verbatim, under a plain heading. These are the
 * places where the brief pulled in two directions; we show rather than hide.
 */
export function Contradictions({ items }: { items: string[] }) {
  const rows = Array.isArray(items) ? items.filter((c) => typeof c === "string" && c.length > 0) : []
  if (rows.length === 0) return null
  return (
    <div className="border border-border bg-card px-4 py-3">
      <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
        Worth knowing
      </h3>
      <ul className="mt-2 space-y-1.5 border-t border-border pt-2">
        {rows.map((c, i) => (
          <li key={i} className="text-xs leading-relaxed text-muted">
            · {c}
          </li>
        ))}
      </ul>
    </div>
  )
}
