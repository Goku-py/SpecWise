function SkeletonCard() {
  return (
    <div className="animate-pulse border border-border bg-card p-4">
      <div className="mb-4 h-40 border border-border bg-paper" />
      <div className="mb-3 space-y-2">
        <div className="h-3 w-1/3 rounded-sm bg-secondary-soft" />
        <div className="h-5 w-3/4 rounded-sm bg-secondary-soft" />
      </div>
      <div className="mb-3 grid grid-cols-2 gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-8 rounded-sm bg-secondary-soft" />
        ))}
      </div>
      <div className="h-5 w-24 rounded-sm bg-secondary-soft" />
    </div>
  )
}

export default function LaptopsLoading() {
  return (
    <div className="mx-auto max-w-[88rem] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mb-6 h-2.5 w-24 animate-pulse rounded-sm bg-card-hover" />
      <div className="mb-8 space-y-3 border-b border-border pb-8">
        <div className="h-12 w-56 animate-pulse rounded-sm bg-card-hover" />
        <div className="h-3 w-80 max-w-full animate-pulse rounded-sm bg-card-hover" />
      </div>
      <div className="mb-5 h-12 animate-pulse rounded-sm bg-card" />
      <div className="mb-5 h-2.5 w-40 animate-pulse rounded-sm bg-card-hover" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  )
}
