import { ReactNode, Suspense } from "react";
import Navbar from "@/app/components/navbar";

function NavbarFallback() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-hairline bg-surface/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-6 lg:px-8">
        <span className="flex items-center gap-2 text-lg font-bold tracking-tight text-black">
          <span
            aria-hidden="true"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-black text-xs font-bold text-canvas"
          >
            JA
          </span>
          Jammu Archive
        </span>
      </div>
    </header>
  );
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* Navbar reads the pathname for active links, which suspends on dynamic
          routes under Cache Components. Streaming it after a static fallback
          keeps every public route prerenderable. */}
      <Suspense fallback={<NavbarFallback />}>
        <Navbar />
      </Suspense>
      {children}
    </>
  );
}
