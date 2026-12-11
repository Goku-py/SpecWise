import { ContentPage } from "@/components/layout/content-page"
import type { Metadata } from "next"
import { SCORING_VERSION_V3 } from "@/lib/recommend/v3/types"
import { faqPage } from "@/lib/structured-data"
import { stringifyJsonLd } from "@/lib/jsonld"

export const metadata: Metadata = {
  title: "Methodology — SpecWise",
  description:
    "How SpecWise scores and ranks laptops: the W/C/V formula, hard filters, relaxation order, confidence tiers, and what our data does not cover.",
  alternates: { canonical: "/methodology" },
}

// Single source for the visible FAQ and the FAQPage JSON-LD so they cannot drift.
const FAQS = [
  {
    question: "How is the overall score calculated?",
    answer:
      "The final score is 0.65 × W + 0.20 × C + 0.15 × V. If you pick best value it becomes 0.55 × W + 0.20 × C + 0.25 × V. W is the weighted capability mean across the dimensions a laptop has data for, C is how well it fits your preferred options, and V is a performance-versus-price rank computed inside the same candidate pool.",
  },
  {
    question: "What happens when a laptop is missing a spec?",
    answer:
      "The missing dimension is excluded from W and the remaining dimension weights renormalize, so a gap never counts as a zero. Gaps also lower the confidence score. We never fill in an unlisted value with an estimate.",
  },
  {
    question: "What if no laptop meets my must-haves?",
    answer:
      "If fewer than three laptops pass the hard filters, the engine relaxes up to three constraints and records each change in a ledger shown with your results. The order is budget, budget again, storage, memory, GPU type, VRAM, refresh rate, display size, ports, weight, battery, CPU cores, then upgradeability. Your OS, condition choice, and budget minimum are never relaxed. If no eligible laptop remains, we ask you to revise your answers instead of showing an ineligible winner.",
  },
  {
    question: "Where do prices come from?",
    answer:
      "Prices may be regional estimates or provider-sourced offers, depending on catalog coverage. Availability and freshness are shown when known; prices can change and should be verified with the retailer. Value compares displayed prices within the candidate pool.",
  },
  {
    question: "What does the confidence label mean?",
    answer:
      "Confidence is 0.6 × data completeness + 0.4 × price freshness. High is 0.80 or above, Medium is 0.55 or above, and everything else is Limited. Confidence never multiplies the score; it describes how much of the picture the data covers.",
  },
  {
    question: "Can a brand pay for a better ranking?",
    answer:
      "No. There is no paid placement. No affiliate links exist today, and if they are added they will never affect W, C, V, filters, or order. Value uses the price you pay, compared within the same pool.",
  },
]

const W_DIMS =
  "CPU, GPU, VRAM, RAM, storage, display, battery, portability and build"

const RELAX_ORDER = [
  "Budget widened by 10%",
  "Budget widened to +25% cumulative",
  "Storage floor lowered one band",
  "Memory floor lowered one band",
  "Dedicated GPU relaxed to a preference",
  "VRAM floor relaxed",
  "Refresh-rate floor relaxed",
  "Display-size floor relaxed",
  "Port set shrunk by one",
  "Weight ceiling relaxed",
  "Battery floor relaxed",
  "CPU-core floor relaxed",
  "Upgradeability relaxed to a preference",
]

export default function MethodologyPage() {
  return (
    <ContentPage>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: stringifyJsonLd(faqPage(FAQS)) }}
      />

      <p className="kicker mb-4">Methodology</p>
      <h1 className="text-foreground">
        Methodology
      </h1>
      <p className="mt-3 font-mono text-xs uppercase tracking-[0.12em] text-muted">
        Last reviewed: December 2026 · Engine {SCORING_VERSION_V3}
      </p>

      <section className="mt-8 space-y-4 text-sm leading-relaxed text-muted">
        <p>
          SpecWise matches your quiz answers against the hardware specs in our
          catalog. Quiz results and category pages use the same deterministic
          engine: the same answers and the same catalog produce the same order,
          every time. This page describes exactly what the engine does — and
          what it does not claim.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-foreground">The score</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Each laptop gets three components on a 0–1 scale. The final score is
          reported as a 0–100 overall figure.
        </p>

        <div
          className="mt-4 overflow-x-auto rounded border border-border"
          role="region"
          aria-label="Score weights table"
          tabIndex={0}
        >
          <table className="w-full text-left text-sm">
            <caption className="sr-only">
              Score components and their weights for standard and best-value
              profiles
            </caption>
            <thead className="bg-card-hover font-mono text-xs uppercase tracking-wider text-muted">
              <tr>
                <th scope="col" className="px-4 py-2.5">Component</th>
                <th scope="col" className="px-4 py-2.5">What it measures</th>
                <th scope="col" className="px-4 py-2.5 text-right">Standard</th>
                <th scope="col" className="px-4 py-2.5 text-right">Best value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <th scope="row" className="px-4 py-3 font-mono text-xs text-foreground">W</th>
                <td className="px-4 py-3 text-muted">
                  Weighted capability mean across available dimensions
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs">0.65</td>
                <td className="px-4 py-3 text-right font-mono text-xs">0.55</td>
              </tr>
              <tr>
                <th scope="row" className="px-4 py-3 font-mono text-xs text-foreground">C</th>
                <td className="px-4 py-3 text-muted">
                  Fit with your preferred (not required) options
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs">0.20</td>
                <td className="px-4 py-3 text-right font-mono text-xs">0.20</td>
              </tr>
              <tr>
                <th scope="row" className="px-4 py-3 font-mono text-xs text-foreground">V</th>
                <td className="px-4 py-3 text-muted">
                  Pool-local rank of performance against price
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs">0.15</td>
                <td className="px-4 py-3 text-right font-mono text-xs">0.25</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="mt-3 font-mono text-xs text-foreground">
          Final = 0.65 W + 0.20 C + 0.15 V · Best value = 0.55 W + 0.20 C + 0.25 V
        </p>

        <dl className="mt-6 space-y-4 text-sm leading-relaxed text-muted">
          <div>
            <dt className="font-semibold text-foreground">
              W — workload fit
            </dt>
            <dd className="mt-1">
              A weighted mean over nine capability dimensions: {W_DIMS}. Your
              workloads set the dimension weights. A dimension the laptop has no
              data for is excluded and the remaining weights renormalize, so a
              missing value is never scored as zero.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-foreground">
              C — preference fit
            </dt>
            <dd className="mt-1">
              How well the laptop meets your operating-system preference. The
              model defines other preference types, but the quiz does not offer
              them yet. Display preferences such as resolution, colour and OLED
              are scored inside W instead. If you set no preferences, C is 1 for
              every laptop.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-foreground">V — value</dt>
            <dd className="mt-1">
              Computed only inside the candidate pool: 0.5 × performance rank +
              0.5 × price rank, both min–max normalised, with price compared on
              a logarithmic scale. Pools with fewer than four laptops, or fewer
              than two priced laptops, get a neutral 0.5, because a rank is not
              meaningful at that size.
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-foreground">
          Hard filters and relaxation
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Before scoring, the engine removes any laptop that fails a must-have:
          budget, operating system, minimum RAM or storage, dedicated GPU or
          VRAM, required ports, and — where you set them — weight, battery life,
          refresh rate, display size, CPU cores, upgradeability and new-only
          (exclude refurbished).
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          If fewer than three laptops pass, the engine relaxes up to{" "}
          <strong className="font-semibold text-foreground">
            three constraints
          </strong>
          , stopping as soon as three pass. It tries them in this order:
        </p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted">
          {RELAX_ORDER.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Never relaxed: your operating system, condition choice, and
          budget minimum. Every relaxation is recorded in a ledger shown with
          your results, so you can see exactly which constraint was loosened.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-foreground">Confidence</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Confidence (K) is 0.6 × data completeness + 0.4 × price freshness.
          High is 0.80 or above, Medium is 0.55 or above, and below that is
          Limited. Confidence never multiplies the final score — it describes
          how much of the picture the catalog actually covers. When two scores
          are within 0.005 of each other, confidence, then price, weight and id
          decide the order; that nudge affects ordering only.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-foreground">
          What we don&apos;t know
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted">
          <li>
            <strong className="font-semibold text-foreground">
              Thermals and sustained power.
            </strong>{" "}
            Thermal behaviour and sustained GPU power (TGP) are not in the
            catalog or the model. Two laptops with the same chip can perform
            differently under load; we do not claim measured sustained
            performance.
          </li>
          <li>
            <strong className="font-semibold text-foreground">
              Measured display data.
            </strong>{" "}
            Brightness in nits and colour-gamut coverage are shown only when the
            catalog has them. We do not run our own panel measurements, and many
            models have no such entries.
          </li>
          <li>
            <strong className="font-semibold text-foreground">
              Unlisted specs.
            </strong>{" "}
            &quot;Not listed&quot; means unknown, not bad. An absent spec is
            excluded from W and lowers confidence rather than counting against
            the laptop.
          </li>
          <li>
            <strong className="font-semibold text-foreground">Prices.</strong>{" "}
            Catalog prices are regional estimates converted from a base US-dollar
            price, not live retailer quotes. They can be stale or differ from
            what a retailer charges, and there are no outbound retailer links
            today. Value compares the displayed prices inside a pool, not
            real-time market prices.
          </li>
          <li>
            <strong className="font-semibold text-foreground">
              Our own testing.
            </strong>{" "}
            We do not benchmark laptops ourselves. Performance figures come from
            the recorded specifications and any benchmark value the catalog
            lists for a model.
          </li>
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-foreground">Independence</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          No paid placement. No affiliate links today; if added, they will never
          affect W, C, V, filters, or order. Value uses the price you pay. A
          manufacturer cannot buy a higher position, a strength label, or a place
          on a category page.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-foreground">
          Frequently asked questions
        </h2>
        <div className="mt-4 space-y-6">
          {FAQS.map((faq) => (
            <div key={faq.question}>
              <h3 className="text-sm font-semibold text-foreground">
                {faq.question}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </section>

      <p className="mt-10 border-t border-border pt-4 font-mono text-xs uppercase tracking-[0.12em] text-muted">
        Last reviewed: December 2026 · Engine {SCORING_VERSION_V3}
      </p>
    </ContentPage>
  )
}
