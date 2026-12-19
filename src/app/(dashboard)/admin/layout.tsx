import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ReactNode, Suspense } from "react";

export const instant = false;

async function AdminGuard({ children }: { children: ReactNode }) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/auth/signin");
  }

  if (session.user.role !== "admin") {
    redirect("/user");
  }

  return <>{children}</>;
}

function AdminGuardFallback() {
  return (
    <div
      className="mx-auto max-w-7xl space-y-6"
      aria-busy="true"
      aria-label="Checking permissions"
    >
      <div className="space-y-2">
        <div className="ja-skeleton h-3 w-24" />
        <div className="ja-skeleton h-9 w-60" />
        <div className="ja-skeleton h-4 w-72" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="ja-skeleton h-28 rounded-xl" />
        ))}
      </div>
      <div className="ja-skeleton h-64 w-full rounded-xl" />
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminGuardFallback />}>
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
