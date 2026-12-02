"use client";

import Link from "next/link";
import { dimLabel } from "@/lib/results-presentation";
import {
  selectPersonalization,
  usePersonalizationSnapshot,
} from "./compare-personalization";

/**
 * DetailMatchStrip — decision-hierarchy strip on `/laptops/[id]`.
 *
 * Reads the same stored v3 DTO + profile + binding as the compare island.
 * Renders ONLY when bound AND a stored item matches this laptopId: stored
 * overall (verbatim) + top-2 strengths evidence + "Back to results" link.
 * Every other state (catalog browsing, stale, unbound, no match) renders
 * null — zero claims, Mode B honesty.
 */
export function DetailMatchStrip({ laptopId }: { laptopId: string }) {
  const snap = usePersonalizationSnapshot();
  const entry =
    selectPersonalization([laptopId], snap.dto, snap.state)?.[0] ?? null;

  if (!entry) return null;

  return (
    <section
      aria-label="How this fits your answers"
      className="mb-8 border border-border bg-card"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
          From your results · Match #{entry.rank} of {entry.total}
        </h2>
        <span className="font-serif text-2xl text-foreground">
          {Number.isInteger(entry.overall) ? String(entry.overall) : entry.overall.toFixed(1)}
        </span>
      </div>
      <div className="px-4 py-3">
        {entry.strengths.length > 0 && (
          <ul className="space-y-1">
            {entry.strengths.slice(0, 2).map(s => (
              <li key={s.dim} className="text-xs leading-relaxed text-foreground">
                <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-accent">
                  {dimLabel(s.dim)}
                </span>{" "}
                <span className="text-muted">{s.evidence}</span>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/results"
          className="mt-2 inline-flex min-h-8 items-center font-mono text-[10px] uppercase tracking-[0.1em] text-accent hover:text-accent-hover"
        >
          Back to results ↗
        </Link>
      </div>
    </section>
  );
}
