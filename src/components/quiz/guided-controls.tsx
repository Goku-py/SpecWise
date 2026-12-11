"use client";

import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function AnswerCard({ active, label, hint, onClick, multiple = false }: {
  active: boolean;
  label: string;
  hint?: string;
  onClick: () => void;
  multiple?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "group flex min-h-24 w-full items-center gap-4 rounded-lg border p-4 text-left transition-[border-color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:p-5",
        active ? "border-foreground/30 bg-[var(--highlight)]" : "border-border bg-transparent hover:border-foreground/50 hover:bg-card",
      )}
    >
      <span aria-hidden="true" className={cn(
        "flex size-6 shrink-0 items-center justify-center border",
        multiple ? "rounded-sm" : "rounded-full",
        active ? "border-[var(--highlight-ink)] bg-[var(--highlight-ink)] text-[var(--highlight)]" : "border-border-strong bg-background",
      )}>
        {active && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span className="min-w-0">
        <span className={cn("block text-base font-semibold leading-snug", active ? "text-[var(--highlight-ink)]" : "text-foreground")}>{label}</span>
        {hint && <span className={cn("mt-1 block text-sm leading-relaxed", active ? "text-[var(--highlight-ink)]/80" : "text-muted")}>{hint}</span>}
      </span>
    </button>
  );
}

export function SummaryRow({ title, text, onEdit }: { title: string; text: string; onEdit: () => void }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-5">
      <div>
        <p className="text-sm text-muted">{title}</p>
        <p className="mt-1 text-base font-medium leading-relaxed text-foreground">{text}</p>
      </div>
      <button type="button" onClick={onEdit} aria-label={`Edit ${title.toLowerCase()}`} className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Edit<ChevronRight className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
