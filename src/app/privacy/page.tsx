import { ContentPage } from "@/components/layout/content-page"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Privacy Policy - SpecWise",
  description: "What data SpecWise stores, why, and how to contact us about it.",
  alternates: { canonical: "/privacy" },
}

export default function PrivacyPage() {
  return (
    <ContentPage>
      <p className="kicker mb-4">Privacy / Plain English</p>
      <h1 className="text-foreground">Privacy Policy</h1>
      <p className="mt-3 font-mono text-xs uppercase tracking-[0.12em] text-muted">
        Last updated: December 2026
      </p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-foreground">What we store</h2>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
          <p>
            When you submit the quiz, the server processes your answers to produce
            recommendations. Your quiz draft, submitted answers, results and appearance
            preferences are saved in this browser so you can return to them. The quiz
            does not ask for an email address. You can export or clear saved quiz data
            from Settings.
          </p>
          <p>
            Your selected region (e.g. US, GB) is kept in a browser cookie so prices show in
            the right currency. IP-based rate-limiting records protect the service from
            abuse. The application attempts to prune database records older than 24 hours;
            hosting providers may keep separate request logs under their own policies.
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
    </ContentPage>
  )
}
