export default function PapersSkeleton() {
  return (
    <div
      className="mx-auto max-w-5xl animate-pulse px-6 py-10 sm:py-14"
      aria-busy="true"
      aria-label="Loading question papers"
    >
      {/* Back link + Header Skeleton */}
      <div className="mb-5 space-y-2">
        <div className="ja-skeleton h-4 w-32" />
      </div>

      <div className="mb-6 space-y-2.5">
        <div className="ja-skeleton h-3 w-20" />
        <div className="ja-skeleton h-9 w-56 sm:h-10 sm:w-64" />
        <div className="ja-skeleton h-4 w-48" />
      </div>

      {/* Filter Bar Skeleton */}
      <div className="mb-4 grid grid-cols-1 gap-3 rounded-xl border border-hairline bg-surface p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-5">
        {[1, 2, 3, 4, 5].map((n) => (
          <div
            key={n}
            className={`ja-skeleton h-9 w-full rounded ${n === 1 ? "sm:col-span-2 lg:col-span-1" : ""}`}
          />
        ))}
      </div>

      {/* Papers List Skeleton */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div
            key={n}
            className="flex flex-row items-stretch gap-3.5 rounded-xl border border-hairline bg-surface p-3.5 shadow-soft sm:gap-4 sm:p-4"
          >
            {/* Preview Thumbnail Placeholder */}
            <div className="ja-skeleton w-20 shrink-0 rounded-lg sm:w-28" />

            {/* Details + Actions Placeholder */}
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <div className="ja-skeleton h-5 w-14 rounded-full" />
                  <div className="ja-skeleton h-5 w-12 rounded-full" />
                </div>
                <div className="ja-skeleton h-4 w-10" />
              </div>

              <div className="space-y-1.5">
                <div className="ja-skeleton h-5 w-2/3" />
                <div className="ja-skeleton h-3.5 w-1/3" />
              </div>

              <div className="flex items-center gap-2 border-t border-hairline pt-2">
                <div className="ja-skeleton h-7 flex-1 rounded-lg" />
                <div className="ja-skeleton h-7 flex-1 rounded-lg" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
