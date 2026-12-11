import Link from "next/link"
import { ArrowDown, ArrowUpRight } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { DiscoveryPreview } from "./discovery-preview"
interface HeroProps { machineCount: number; priceCount: number; regionCount: number; region: string; currency: string }
export function Hero({ machineCount, region, currency }: HeroProps) {
  return <section className="field-hero" aria-labelledby="hero-title">
    <div className="field-container">
      <div className="hero-folio editorial-label"><span>Independent laptop guidance</span><span>{region} / {currency} <span className="folio-dot" /></span></div>
      <div className="hero-composition">
        <h1 id="hero-title" className="field-display">Find your<br /><em>kind of</em> power<span className="text-accent">.</span></h1>
        <div className="hero-aside"><p className="editorial-label">Less guesswork. More possibility.</p><p className="hero-intro">For what you do.<br />And what you’ll do next.</p><p className="mt-5 max-w-sm text-base leading-relaxed text-muted">Tell us about your day. We’ll turn the specs into a shortlist you can actually understand.</p><Link href="/quiz" className={buttonVariants({ size: "lg", className: "mt-7" })}>Find my laptop <ArrowUpRight className="size-5" /></Link><p className="mt-4 text-xs text-muted">No account. No spec knowledge. No paid placement.</p></div>
      </div>
      <div className="hero-study-caption editorial-label"><span>01 / The right tools change things</span><a href="#find-your-use" className="inline-flex min-h-11 items-center gap-2">Explore your possibilities <ArrowDown className="size-3.5" /></a></div>
      <DiscoveryPreview />
      <div className="hero-footnote"><p>{machineCount > 0 ? <><strong>{machineCount.toLocaleString()}</strong> configurations. One starting point: you.</> : "A curated catalog. A clearer starting point."}</p><Link href="/laptops" className="inline-flex min-h-11 items-center gap-2">Explore the full index <ArrowUpRight className="size-4" /></Link></div>
    </div>
  </section>
}
