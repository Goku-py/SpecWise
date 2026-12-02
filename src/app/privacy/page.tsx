import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Privacy Policy - SpecWise",
  description: "What data SpecWise stores, why, and how to contact us about it.",
  alternates: { canonical: "/privacy" },
}

export default function PrivacyPage() {
  return (
    <article className="prose-manual mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <p className="kicker mb-4">Privacy / Plain English</p>
      <h1 className="text-foreground">Privacy Policy</h1>
      <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
        Last updated: August 2026
      </p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-foreground">What we store</h2>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
          <p>
            When you complete the quiz, we temporarily process your answers to produce
            recommendations. If you choose to enter your email to receive results, we store
            it together with your quiz answers and selected region so we can send you the
            results and re-send them on request.
          </p>
          <p>
            Your selected region (e.g. US, GB) is kept in a browser cookie so prices show in
            the right currency. We also store anonymous rate-limiting counters (IP-based,
            IP discarded after 24 hours) to protect the service from abuse.
          </p>
          <p>We do not sell personal data, and we do not use advertising trackers.</p>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-foreground">Affiliate links</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          We do not currently use affiliate links. If we add them, this page will describe
          them, and they will never affect the ranking or the order of results. Affiliate
          networks would only record that a referral came from this site; we would not
          receive your purchase details.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-foreground">Contact</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          To ask what data we hold about you, or to request deletion, email{" "}
          <a href="mailto:hello@specwise.dev" className="text-accent underline-offset-2 hover:underline">
            hello@specwise.dev
          </a>
          .
        </p>
      </section>
    </article>
  )
}
