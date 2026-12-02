import type { Metadata, Viewport } from "next"
import { Figtree, JetBrains_Mono } from "next/font/google"
import "./globals.css"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { ThemeProvider } from "@/components/theme/theme-provider"
import { NO_FLASH_SCRIPT } from "@/components/theme/theme"
import { MotionPreference } from "@/components/settings/motion-preference"
import { MOTION_ATTRIBUTE_SCRIPT } from "@/lib/settings"
import { stringifyJsonLd } from "@/lib/jsonld"
import { siteUrl } from "@/lib/site-url"

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
})

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
})

// A missing NEXT_PUBLIC_APP_URL in production silently poisons canonicals,
// sitemap and JSON-LD with localhost, so deployments fail loudly instead.
const BASE_URL = siteUrl()

const SITE_TITLE = "SpecWise — Laptop recommendations"
const SITE_DESCRIPTION =
  "Tell us what you run. SpecWise turns your workload into hardware requirements and a ranked laptop short list with the reasoning shown."

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: ["/icon.svg"],
    apple: [{ url: "/apple-icon.png" }],
  },
  openGraph: {
    siteName: "SpecWise",
    type: "website",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
}

// Theme-aware chrome color: paper / ink tokens from globals.css.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F3EFE4" },
    { media: "(prefers-color-scheme: dark)", color: "#101110" },
  ],
}

// Statically serialized site-wide structured data (Organization + WebSite).
const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${BASE_URL}/#organization`,
      name: "SpecWise",
      url: BASE_URL,
    },
    {
      "@type": "WebSite",
      "@id": `${BASE_URL}/#website`,
      name: "SpecWise",
      url: BASE_URL,
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: new URL("/laptops?q={search_term_string}", BASE_URL).toString(),
        },
        "query-input": "required name=search_term_string",
      },
    },
  ],
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${figtree.variable} ${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        {/* Theme pre-paint: applies stored/OS theme before first paint (no-flash). */}
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH_SCRIPT }} />
        {/* Motion pre-paint: applies the stored reduce-motion preference. */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_ATTRIBUTE_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: stringifyJsonLd(siteJsonLd) }}
        />
        <ThemeProvider>
        <MotionPreference />
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Header />
        <main id="main" className="flex-1">{children}</main>
        <Footer />
        </ThemeProvider>
      </body>
    </html>
  )
}
