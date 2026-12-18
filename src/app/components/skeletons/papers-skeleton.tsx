export default function PapersSkeleton() {
  return (
    <div className="max-w-5xl mx-auto p-6 animate-pulse">
      {/* Header & Filter Bar Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div className="space-y-2">
          <div className="h-8 w-52 bg-gray-200 dark:bg-gray-800 rounded-md" />
          <div className="h-4 w-72 bg-gray-200 dark:bg-gray-800 rounded-md" />
        </div>
        <div className="flex gap-3">
          <div className="h-10 w-36 bg-gray-200 dark:bg-gray-800 rounded-lg" />
          <div className="h-10 w-56 bg-gray-200 dark:bg-gray-800 rounded-lg" />
        </div>
      </div>

      {/* Papers List Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div
            key={n}
            className="p-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <div className="h-6 w-20 bg-gray-200 dark:bg-gray-800 rounded-full" />
                <div className="h-6 w-16 bg-gray-200 dark:bg-gray-800 rounded-full" />
              </div>
              <div className="h-4 w-20 bg-gray-200 dark:bg-gray-800 rounded" />
            </div>

            <div className="space-y-2">
              <div className="h-6 w-2/3 bg-gray-200 dark:bg-gray-800 rounded" />
              <div className="h-4 w-1/3 bg-gray-200 dark:bg-gray-800 rounded" />
            </div>

            <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex gap-3">
              <div className="h-9 flex-1 bg-gray-200 dark:bg-gray-800 rounded-lg" />
              <div className="h-9 flex-1 bg-gray-200 dark:bg-gray-800 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
