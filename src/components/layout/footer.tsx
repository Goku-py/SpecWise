import Link from "next/link"
import { Wordmark } from "@/components/brand/logo"
import { SCORING_VERSION_V3 } from "@/lib/recommend/v3/types"
import { ILLUSTRATIVE_CREDIT_URL } from "@/lib/illustrative-images"

const INDEX_LINKS = [
  { href: "/quiz", label: "Start a match", index: "01" },
  { href: "/laptops", label: "Explore laptops", index: "02" },
  { href: "/compare", label: "Compare", index: "03" },
  { href: "/methodology", label: "How it works", index: "04" },
  { href: "/about", label: "About", index: "05" },
  { href: "/settings", label: "Settings", index: "06" },
] as const

const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
] as const

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="mx-auto max-w-[88rem] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Wordmark className="text-foreground" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">
              A laptop recommendation site. Tell us what you run; we translate it into
              hardware requirements and show the reasoning, trade-offs and limits
              behind every pick.
            </p>
            <p className="mt-5 font-mono text-xs uppercase leading-relaxed tracking-[0.12em] text-text-tertiary">
              Engine {SCORING_VERSION_V3} · Clear reasoning · No paid placement
            </p>
          </div>

          <nav aria-labelledby="footer-index" className="lg:col-span-4">
            <h3
              id="footer-index"
              className="font-mono text-xs uppercase tracking-[0.16em] text-muted"
            >
              Explore
            </h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-6">
              {INDEX_LINKS.map(({ href, label, index }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="flex min-h-9 items-baseline gap-2 border-b border-border py-2 text-sm text-foreground transition-colors hover:text-accent"
                  >
                    <span aria-hidden="true" className="mr-2 font-mono text-xs text-accent">{index}</span>{label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-3">
            <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
              Source &amp; contact
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-muted">
              <li>
                <a
                  href="https://github.com/Goku-py/SpecWise"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-foreground"
                >
                  Source code ↗
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/Goku-py/SpecWise/issues"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-foreground"
                >
                  Report an issue ↗
                </a>
              </li>
              <li>
                <a href="mailto:hello@specwise.dev" className="transition-colors hover:text-foreground">
                  hello@specwise.dev
                </a>
              </li>
            </ul>
            <div className="mt-5 flex gap-4">
              {LEGAL_LINKS.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className="font-mono text-xs uppercase tracking-[0.12em] text-text-tertiary transition-colors hover:text-foreground"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-border pt-5">
          <p className="max-w-3xl text-xs leading-relaxed text-muted">
            No paid placement. We do not currently use affiliate links; if we add
            them, they will never affect rankings.{" "}
            <Link
              href="/methodology"
              className="font-medium text-accent underline underline-offset-2 hover:text-accent-hover"
            >
              Read the method
            </Link>
            .
          </p>
          <p className="mt-3 font-mono text-xs uppercase tracking-[0.12em] text-text-tertiary">
            © {new Date().getFullYear()} SpecWise
          </p>
          <p className="mt-2 font-mono text-xs leading-relaxed tracking-[0.04em] text-text-tertiary">
            Photography:{" "}
            <a
              href={ILLUSTRATIVE_CREDIT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 transition-colors hover:text-foreground"
            >
              Unsplash
            </a>{" "}
            — illustrative, not the exact model.
          </p>
        </div>
      </div>
    </footer>
  )
}
