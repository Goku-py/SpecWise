import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="bg-background">
      <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col justify-center px-4 py-24 sm:px-6">
        <p className="kicker">A small detour · 404</p>
        <h1 className="mt-4 text-display text-foreground">Let’s get you back on track.</h1>
        <p className="lede mt-5">
          The page you&apos;re looking for doesn&apos;t exist or has moved. Start a
          match, or browse the catalog instead.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link href="/" className={buttonVariants()}>
            Back to home
          </Link>
          <Link href="/laptops" className={buttonVariants({ variant: "outline" })}>
            Browse the catalog
          </Link>
        </div>
      </div>
    </div>
  )
}
