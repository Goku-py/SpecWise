function SkeletonCard() {
  return (
    <div className="animate-pulse border-b border-border pb-6">
      <div className="mb-3 h-6 w-1/3 bg-secondary" />
      <div className="mb-5 h-56 rounded-lg border border-border bg-card" />
      <div className="mb-3 space-y-2">
        <div className="h-3 w-1/3 rounded-sm bg-secondary-soft" />
        <div className="h-5 w-3/4 rounded-sm bg-secondary-soft" />
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 border-y border-border py-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-8 rounded-sm bg-secondary-soft" />
        ))}
      </div>
      <div className="h-7 w-32 bg-secondary-soft" />
      <div className="mt-5 h-11 rounded-lg bg-secondary-soft" />
    </div>
  )
}

export default function LaptopsLoading() {
  return (
    <div role="status" aria-label="Loading laptops" aria-busy="true" className="mx-auto max-w-[88rem] px-5 py-12 sm:px-8 lg:px-10 lg:py-16">
      <div className="mb-6 h-2.5 w-24 animate-pulse rounded-sm bg-card-hover" />
      <div className="mb-8 space-y-3 border-b border-border pb-8">
        <div className="h-12 w-56 animate-pulse rounded-sm bg-card-hover" />
        <div className="h-3 w-80 max-w-full animate-pulse rounded-sm bg-card-hover" />
      </div>
      <div className="mb-5 h-12 animate-pulse rounded-sm bg-card" />
      <div className="mb-5 h-2.5 w-40 animate-pulse rounded-sm bg-card-hover" />
      <div className="grid gap-x-7 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  )
}
