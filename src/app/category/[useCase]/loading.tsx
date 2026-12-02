export default function CategoryLoading() {
  return (
    <div className="mx-auto max-w-[88rem] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mb-6 h-2.5 w-24 animate-pulse rounded-sm bg-card-hover" />
      <div className="mb-8 space-y-3 border-b border-border pb-8">
        <div className="h-2.5 w-32 animate-pulse rounded-sm bg-card-hover" />
        <div className="h-12 w-72 max-w-full animate-pulse rounded-sm bg-card-hover" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded-sm bg-card-hover" />
      </div>
      <div className="mb-6 h-80 animate-pulse border border-border bg-card" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-64 animate-pulse border border-border bg-card" />
        <div className="h-64 animate-pulse border border-border bg-card" />
      </div>
    </div>
  )
}
