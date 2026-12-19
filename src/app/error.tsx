"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorBoundary({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-canvas-soft px-6 py-16">
      <div className="w-full max-w-md rounded-xl border border-hairline bg-surface p-8 text-center shadow-soft">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.125px] text-ink-faint">
          Something went wrong
        </p>
        <h1 className="mt-3 text-2xl font-bold tracking-[-0.03rem] text-ink">
          We hit an unexpected error
        </h1>
        <p className="mt-2 text-sm leading-6 text-ink-secondary">
          This section failed to load. You can try again, or head back to the
          home page and continue from there.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex items-center rounded-full bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-active cursor-pointer"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex items-center rounded-full border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink shadow-soft transition-colors hover:bg-canvas-soft"
          >
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
