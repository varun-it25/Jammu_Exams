export default function CollegesSkeleton() {
  return (
    <div className="max-w-6xl mx-auto p-6 animate-pulse">
      {/* Header & Search Bar Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div className="space-y-2">
          <div className="h-8 w-44 bg-gray-200 dark:bg-gray-800 rounded-md" />
          <div className="h-4 w-64 bg-gray-200 dark:bg-gray-800 rounded-md" />
        </div>
        <div className="h-10 w-full sm:w-72 bg-gray-200 dark:bg-gray-800 rounded-lg" />
      </div>

      {/* Responsive 3-Column Card Grid Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div
            key={n}
            className="flex flex-col overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900"
          >
            {/* Image Banner Placeholder */}
            <div className="h-40 w-full bg-gray-200 dark:bg-gray-800" />

            {/* Card Body Placeholder */}
            <div className="p-5 space-y-3 flex-1">
              <div className="flex items-center justify-between">
                <div className="h-5 w-16 bg-gray-200 dark:bg-gray-800 rounded-full" />
                <div className="h-4 w-24 bg-gray-200 dark:bg-gray-800 rounded" />
              </div>
              <div className="h-6 w-4/5 bg-gray-200 dark:bg-gray-800 rounded" />
              <div className="h-4 w-1/2 bg-gray-200 dark:bg-gray-800 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}