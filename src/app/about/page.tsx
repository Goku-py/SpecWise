import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "About — SpecWise",
  description: "How SpecWise recommends laptops: a transparent quiz, detailed spec comparison, and regional pricing.",
  alternates: { canonical: "/about" },
}

export default function AboutPage() {
  return (
    <article className="prose-manual mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <p className="kicker mb-4">About SpecWise</p>
      <h1 className="text-foreground">Request the spec. Not the sales pitch.</h1>
      <p className="lede mt-4">
        SpecWise is an independent laptop recommendation site. Tell us what you run; we
        translate it into hardware requirements and show the reasoning.
      </p>

      <section className="mt-8 space-y-4 text-sm leading-relaxed text-muted">
        <p>
          SpecWise is a laptop recommendation site. You answer a short quiz about how you
          work, game, or study, and we rank laptops from our catalog against your answers.
          Every laptop in the catalog has a detailed spec sheet, and prices are shown per
          region in local currency.
        </p>
        <p>
          The catalog holds a curated set of laptops with per-region price estimates
          in local currency. Recommendations are produced by comparing your quiz answers
          to each laptop&apos;s specs — the comparison logic is deterministic and runs
          server-side on every quiz submission. The scoring method and its limits are
          documented in the{" "}
          <Link href="/methodology" className="text-accent underline-offset-2 hover:underline">
            methodology
          </Link>
          .
        </p>
        <p>
          We are a small independent project, not affiliated with any laptop manufacturer.
          We do not currently use affiliate links. If we add them, they will never affect
          the ranking or the order of results.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-foreground">Contact</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Questions about the site, the data, or a correction? Email{" "}
          <a href="mailto:hello@specwise.dev" className="text-accent underline-offset-2 hover:underline">
            hello@specwise.dev
          </a>
          .
        </p>
      </section>

      <p className="mt-10 border-t border-border pt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
        Independent · No paid placement
      </p>
    </article>
  )
}
