export default function CollegesSkeleton() {
  return (
    <div
      className="mx-auto max-w-6xl animate-pulse px-6 py-10 sm:py-14"
      aria-busy="true"
      aria-label="Loading colleges"
    >
      {/* Header & Search Bar Skeleton */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2.5">
          <div className="ja-skeleton h-3 w-28" />
          <div className="ja-skeleton h-9 w-44 sm:h-10 sm:w-52" />
          <div className="ja-skeleton h-4 w-64 sm:w-80" />
        </div>
        <div className="ja-skeleton h-10 w-full rounded-lg sm:w-72" />
      </div>

      {/* Responsive 3-Column Card Grid Skeleton */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div
            key={n}
            className="flex flex-col overflow-hidden rounded-xl border border-hairline bg-surface shadow-soft"
          >
            {/* Image Banner Placeholder */}
            <div className="ja-skeleton h-40 w-full rounded-none" />

            {/* Card Body Placeholder */}
            <div className="flex-1 space-y-3 p-5">
              <div className="flex items-center justify-between">
                <div className="ja-skeleton h-5 w-16 rounded-full" />
                <div className="ja-skeleton h-4 w-24" />
              </div>
              <div className="ja-skeleton h-5 w-4/5" />
              <div className="ja-skeleton h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
