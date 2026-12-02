import Link from "next/link"
import { ArrowRight } from "lucide-react"

/**
 * Anatomy of a result - the three scores behind every ranking and how they
 * are weighted. Mirrors the published weighting; no sample laptop, no sample
 * score, nothing that could read as live data.
 */
export const RESULT_WEIGHTS = { W: 0.65, C: 0.2, V: 0.15 } as const

export interface ResultDimension {
  key: keyof typeof RESULT_WEIGHTS
  name: string
  weight: number
  blurb: string
}

export const RESULT_DIMENSIONS: readonly ResultDimension[] = [
  {
    key: "W",
    name: "Workload fit",
    weight: RESULT_WEIGHTS.W,
    blurb: "How well the machine handles the work you actually run - processor, graphics, memory, storage, display, battery, portability, and build.",
  },
  {
    key: "C",
    name: "Requirements fit",
    weight: RESULT_WEIGHTS.C,
    blurb: "The software, brand and feature preferences you set - the use-anything options that tilt the pick.",
  },
  {
    key: "V",
    name: "Value",
    weight: RESULT_WEIGHTS.V,
    blurb: "What you pay against what you get — capability per price, compared within the same result set.",
  },
] as const

/** Every result carries its strengths and trade-offs. */
export const RESULT_ANATOMY_NOTE =
  "Every result names its strengths and trade-offs - what it does well, and what it gives up."

/** Derived from the same weights the rows show, so the two can never drift. */
export const FINAL_FORMULA = `Final = ${RESULT_DIMENSIONS.map(
  (d) => `${d.weight.toFixed(2)} ${d.key}`,
).join(" + ")}`

/** The value priority changes the top-level weighting; the others tilt W. */
export const VALUE_FORMULA_NOTE =
  'Choosing "Good value" shifts it to 0.55 W + 0.20 C + 0.25 V. Other priorities tilt the weights inside Workload fit.'

/**
 * ResultAnatomy — honest description of a result, no fabricated example.
 * Statement left, score anatomy as a ruled ledger right.
 */
export function ResultAnatomy() {
  return (
    <section aria-labelledby="proof-title" className="border-b border-border">
      <div className="mx-auto max-w-[88rem] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <p className="eyebrow mb-5">Result anatomy</p>
            <h2 id="proof-title" className="max-w-md text-heading text-foreground">
              Every pick explains itself.
            </h2>
            <p className="lede mt-5">
              Three scores, a published weighting, and a plain-language reason
              behind each pick. No black box.
            </p>
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-muted">
              {RESULT_ANATOMY_NOTE}
            </p>
            <Link
              href="/methodology"
              className="link-rule link-rule-hover mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-foreground"
            >
              Read the full method
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="lg:col-span-7">
            <div className="border border-border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3 sm:px-6">
                <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                  How a score is built
                </h3>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-text-tertiary">
                  Fixed weighting
                </p>
              </div>
              <ul>
                {RESULT_DIMENSIONS.map((dimension, i) => (
                  <li
                    key={dimension.key}
                    className={`grid grid-cols-[3.25rem_1fr_auto] items-start gap-4 px-5 py-5 sm:px-6 ${
                      i > 0 ? "border-t border-border" : ""
                    }`}
                  >
                    <span className="font-serif text-4xl leading-none text-accent">
                      {dimension.key}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-foreground">{dimension.name}</p>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{dimension.blurb}</p>
                    </div>
                    <span className="font-mono text-sm text-foreground">
                      × {dimension.weight.toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="border-t border-border px-5 py-4 font-mono text-xs text-foreground sm:px-6">
                {FINAL_FORMULA}
              </p>
              <p className="border-t border-border px-5 py-4 text-xs leading-relaxed text-muted sm:px-6">
                {VALUE_FORMULA_NOTE}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
