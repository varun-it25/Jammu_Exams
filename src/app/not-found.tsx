import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-canvas-soft px-6 py-16">
      <div className="w-full max-w-md rounded-xl border border-hairline bg-surface p-8 text-center shadow-soft">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.125px] text-black-faint">
          404 · Not found
        </p>
        <h1 className="mt-3 text-2xl font-bold tracking-[-0.03rem] text-black">
          This page isn&apos;t in the archive
        </h1>
        <p className="mt-2 text-sm leading-6 text-black-secondary">
          The page you were looking for may have moved, or the link might be
          out of date. Try browsing the question papers instead.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/pyq"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-active"
          >
            Browse papers
            <span aria-hidden="true">→</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center rounded-full border border-hairline bg-surface px-4 py-2 text-sm font-medium text-black shadow-soft transition-colors hover:bg-canvas-soft"
          >
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
