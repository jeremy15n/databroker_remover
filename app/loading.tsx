/** Skeleton shown while a page's server data loads (breach lookups can take a few seconds). */
export default function Loading() {
  const bar = "animate-pulse rounded-md bg-white/[0.06]";
  return (
    <div className="space-y-8" role="status" aria-label="Loading">
      <div className="space-y-3 border-b border-line pb-6">
        <div className={`${bar} h-3 w-20`} />
        <div className={`${bar} h-8 w-72`} />
        <div className={`${bar} h-4 w-96 max-w-full`} />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-3 rounded-xl border border-line bg-surface p-4">
            <div className={`${bar} h-3 w-24`} />
            <div className={`${bar} h-7 w-14`} />
            <div className={`${bar} h-3 w-32`} />
          </div>
        ))}
      </div>
      <div className="panel">
        <div className="panel-header">
          <div className={`${bar} h-4 w-40`} />
        </div>
        <div className="divide-line">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4">
              <div className={`${bar} h-5 w-16`} />
              <div className="flex-1 space-y-2">
                <div className={`${bar} h-4 w-2/3`} />
                <div className={`${bar} h-3 w-1/2`} />
              </div>
              <div className={`${bar} h-8 w-24`} />
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">Loading...</span>
    </div>
  );
}
