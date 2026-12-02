/** Shared quiz controls: a toggle chip, a 3-way preference segment, its note. */
"use client";

import { cn } from "@/lib/utils";

export type KindChoice = "none" | "prefer" | "must";

export function Chip({
  active,
  onClick,
  children,
  label,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      className={cn(
        "min-h-10 rounded-sm border px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        active
          ? "border-accent bg-secondary text-foreground"
          : "border-border bg-card text-muted hover:border-border-strong hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function KindSegment({
  legend,
  value,
  onChange,
  choices = ["none", "prefer", "must"],
  mustLabel = "Must-have",
}: {
  legend: string;
  value: KindChoice;
  onChange: (v: KindChoice) => void;
  choices?: KindChoice[];
  mustLabel?: string;
}) {
  const labels: Record<KindChoice, string> = {
    none: "No preference",
    prefer: "Prefer",
    must: mustLabel,
  };
  return (
    <div
      role="radiogroup"
      aria-label={legend}
      className="inline-flex flex-wrap gap-px border border-border bg-border"
    >
      {choices.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          onClick={() => onChange(c)}
          className={cn(
            "min-h-9 px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:z-10",
            value === c
              ? "bg-accent text-[var(--on-signal)]"
              : "bg-card text-muted hover:bg-card-hover hover:text-foreground",
          )}
        >
          {labels[c]}
        </button>
      ))}
    </div>
  );
}

export function KindNote({
  mode,
  preferText,
  mustText,
}: {
  mode: KindChoice;
  preferText: string;
  mustText: string;
}) {
  if (mode === "none") return null;
  return (
    <p className="mt-2 text-xs leading-relaxed text-muted">
      {mode === "prefer" ? preferText : mustText}
    </p>
  );
}
