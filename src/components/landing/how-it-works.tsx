const STEPS = [
  {
    n: "01",
    title: "Describe the work",
    body: "Pick the workloads you actually run — code, games, edits, models, study, or everyday office work. No spec knowledge required.",
  },
  {
    n: "02",
    title: "Translate the requirements",
    body: "Your usage becomes concrete hardware needs: memory, processor, graphics, display, battery, weight. Preferences stay separate from must-haves.",
  },
  {
    n: "03",
    title: "Read the match report",
    body: "Get a short ranked list with the reasoning, the trade-offs, the confidence, and every constraint the engine had to relax.",
  },
] as const

/**
 * HowItWorks — a ruled method index, not a card carousel. Keeps the
 * #methodology anchor used by the header and homepage links.
 */
export function HowItWorks() {
  return (
    <section id="methodology" aria-labelledby="methodology-title" className="border-b border-border bg-card">
      <div className="mx-auto max-w-[88rem] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow mb-5">Method</p>
            <h2 id="methodology-title" className="max-w-sm text-heading text-foreground">
              From what you run to what you buy.
            </h2>
            <p className="lede mt-5">
              Three steps. No spec-sheet archaeology required.
            </p>
            <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              ~2 min · optional refinement · no account
            </p>
          </div>

          <ol className="lg:col-span-8">
            {STEPS.map((step, i) => (
              <li
                key={step.n}
                className={`grid gap-3 py-7 sm:grid-cols-12 sm:gap-6 ${
                  i > 0 ? "border-t border-border" : "pt-0"
                }`}
              >
                <h3 className="text-2xl font-semibold leading-tight text-foreground sm:col-span-4">
                  {step.title}
                </h3>
                <p className="max-w-xl text-sm leading-relaxed text-muted sm:col-span-8">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
