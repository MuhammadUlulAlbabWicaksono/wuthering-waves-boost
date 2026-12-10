export default function DashboardLoading() {
  return (
    <div className="min-h-screen w-full bg-[#090B10]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 p-4 pt-24 lg:grid-cols-12 lg:p-8 lg:pt-28 animate-pulse">
        {/* Sidebar Skeleton (lg:col-span-3) */}
        <aside className="lg:col-span-3">
          <div className="rounded-2xl border border-white/[0.08] bg-[#11151E] p-6 space-y-6">
            <div className="flex flex-col items-center gap-3">
              <div className="h-20 w-20 rounded-full bg-slate-800" />
              <div className="h-5 w-36 rounded bg-slate-800" />
              <div className="h-3.5 w-28 rounded bg-slate-800/70" />
            </div>
            <div className="h-px bg-slate-800" />
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="h-3.5 w-24 rounded bg-slate-800/70" />
                  <div className="h-3.5 w-14 rounded bg-slate-800" />
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Content Skeleton (lg:col-span-9) */}
        <section className="lg:col-span-9 space-y-6">
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-6 space-y-6">
            <div className="h-4 w-32 rounded bg-slate-800" />

            {/* Category Tabs Skeleton */}
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-9 w-28 rounded-lg bg-slate-800" />
              ))}
            </div>

            {/* Master-Detail Catalog Skeleton */}
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="lg:w-1/4 space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-10 w-full rounded-lg bg-slate-800/70" />
                ))}
              </div>
              <div className="lg:w-3/4 space-y-3">
                <div className="h-10 w-full rounded-lg bg-slate-800" />
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-12 w-full rounded-lg bg-slate-800/60" />
                ))}
              </div>
            </div>
          </div>

          {/* Form Section Skeleton */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-6 space-y-4">
            <div className="h-4 w-44 rounded bg-slate-800" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="h-10 rounded-lg bg-slate-800/70" />
              <div className="h-10 rounded-lg bg-slate-800/70" />
              <div className="h-10 rounded-lg bg-slate-800/70" />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
