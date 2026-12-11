import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowRight } from "lucide-react"

export function ContentPage({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 lg:py-16">
    <nav aria-label="Breadcrumb" className="mb-8 text-sm text-muted"><Link href="/" className="hover:text-accent">Home</Link><span className="mx-2">/</span>Inside SpecWise</nav>
    <div className="grid gap-10 border-t border-border pt-8 lg:grid-cols-[1fr_15rem] lg:gap-20 lg:pt-12"><article className="prose-manual min-w-0">{children}</article>
      <aside className="self-start border-l border-border pl-6 lg:sticky lg:top-28"><p className="editorial-label">Field notes / SpecWise</p><p className="mt-4 font-display text-3xl italic leading-tight">The thinking behind your next choice.</p><nav aria-label="About SpecWise" className="mt-6">{[{ href: "/about", label: "Our story" }, { href: "/methodology", label: "How matching works" }, { href: "/privacy", label: "Your privacy" }, { href: "/terms", label: "Terms of use" }, { href: "/settings", label: "Your preferences" }].map((link, i) => <Link key={link.href} href={link.href} className="group flex min-h-12 items-center justify-between gap-3 border-b border-border text-sm text-muted transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-ring"><span><span className="mr-3 font-mono text-xs">0{i + 1}</span>{link.label}</span><ArrowRight className="size-4 transition-transform duration-200 motion-safe:group-hover:translate-x-1" /></Link>)}</nav><Link href="/quiz" className="mt-7 flex min-h-12 items-center justify-between gap-4 rounded-lg bg-accent px-4 font-semibold text-[var(--on-signal)] focus-visible:outline-2 focus-visible:outline-ring">Find my laptop<ArrowRight className="size-4" /></Link></aside>
    </div>
  </div>
}
