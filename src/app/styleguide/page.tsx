import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { H2 } from "@/components/ui/heading"

export const metadata: Metadata = {
  title: "Styleguide",
  robots: { index: false, follow: false },
}

const COLORS = [
  "--paper",
  "--panel",
  "--ink",
  "--ink-muted",
  "--rule",
  "--signal",
  "--signal-soft",
  "--highlight",
  "--success",
  "--warning",
  "--danger",
  "--m3-surface",
  "--m3-surface-container",
  "--m3-on-surface",
  "--m3-outline",
] as const

const TYPE = [
  { className: "text-display", token: "--text-display", size: "44 → 84" },
  { className: "text-heading", token: "--text-heading", size: "36" },
  { className: "text-title", token: "--text-title", size: "24" },
  { className: "text-lead", token: "--text-lead", size: "19" },
  { className: "text-body", token: "--text-body", size: "16" },
  { className: "text-label", token: "--text-label", size: "14" },
  { className: "text-caption", token: "--text-caption", size: "12" },
] as const

const RADII = [
  { className: "rounded-none", token: "--radius-xs (0)", size: "0" },
  { className: "rounded-sm", token: "--radius-sm (8)", size: "8" },
  { className: "rounded-md", token: "--radius-md (12)", size: "12" },
  { className: "rounded-lg", token: "--radius-lg (16)", size: "16" },
] as const

const VARIANTS = ["primary", "secondary", "outline", "ghost", "danger"] as const

function Foundations() {
  return (
    <div className="space-y-8">
      <Card>
        <H2 className="mb-4">Color roles</H2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {COLORS.map((token) => (
            <li key={token}>
              <div
                className="h-10 w-full rounded border border-border"
                style={{ background: `var(${token})` }}
              />
              <p className="mt-1 font-mono text-caption text-muted">{token}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <H2 className="mb-4">Type scale</H2>
        <div className="space-y-3">
          {TYPE.map(({ className, token, size }) => (
            <div key={token}>
              <p className="font-mono text-caption text-muted">{token} · {size}px</p>
              <p className={className}>Calibrated, never loud — SpecWise.</p>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <H2 className="mb-4">Radii</H2>
        <div className="flex flex-wrap items-end gap-4">
          {RADII.map(({ className, token, size }) => (
            <div key={token}>
              <div className={`h-16 w-16 border border-border-strong bg-card-hover ${className}`} />
              <p className="mt-1 font-mono text-caption text-muted">{size}px · {token}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <H2 className="mb-4">Buttons</H2>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {VARIANTS.map((variant) => (
              <Button key={variant} variant={variant}>
                {variant}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
            <Button disabled>Disabled</Button>
          </div>
        </div>
      </Card>
    </div>
  )
}

/**
 * Dev-only visual reference for tokens and primitives. Production requests
 * 404 — this route is never a public page. Tokens are previewed by scoping
 * the existing [data-theme] selectors, so both palettes render side by side.
 */
export default function StyleguidePage() {
  if (process.env.NODE_ENV === "production") notFound()

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="kicker mb-3">Dev / Visual reference</p>
      <h1 className="text-display">Styleguide</h1>
      <p className="lede mt-3">
        SpecWise design tokens: paper and ink, one ultramarine signal, square panels,
        hairline rules, Source Sans 3 type over Jost data.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section aria-label="Light theme preview" data-theme="light" className="border border-border bg-background p-4 text-foreground sm:p-6">
          <p className="eyebrow mb-4">Light</p>
          <Foundations />
        </section>
        <section aria-label="Dark theme preview" data-theme="dark" className="border border-border bg-background p-4 text-foreground sm:p-6">
          <p className="eyebrow mb-4">Dark</p>
          <Foundations />
        </section>
      </div>
    </div>
  )
}
