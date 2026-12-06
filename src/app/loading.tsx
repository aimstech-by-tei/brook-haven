/**
 * Instant route-transition placeholder. Mirrors the PageHeader + content grid
 * so navigation feels immediate and the layout does not jump when data lands.
 */
export default function Loading() {
  return (
    <div role="status" aria-live="polite" aria-label="Loading page" className="animate-fade-in">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl space-y-4 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div className="h-3 w-32 animate-pulse rounded-full bg-slate-200" />
          <div className="h-6 w-48 animate-pulse rounded-full bg-emerald-100" />
          <div className="h-10 w-full max-w-md animate-pulse rounded-xl bg-slate-200" />
          <div className="h-4 w-full max-w-2xl animate-pulse rounded-full bg-slate-100" />
          <div className="h-4 w-2/3 max-w-xl animate-pulse rounded-full bg-slate-100" />
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 py-10 sm:px-6 md:grid-cols-2 lg:grid-cols-3 lg:px-8">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
