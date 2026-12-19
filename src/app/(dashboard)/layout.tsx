import DashboardShell from "@/app/components/dashboard-shell";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ReactNode, Suspense } from "react";

export const instant = false;

async function AuthenticatedShell({ children }: { children: ReactNode }) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/auth/signin");
  }

  return (
    <DashboardShell
      userName={session.user.name}
      userRole={session.user.role ?? "user"}
    >
      {children}
    </DashboardShell>
  );
}

function ShellFallback() {
  return (
    <div
      className="flex min-h-screen w-full bg-canvas-soft"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      <div className="hidden w-64 shrink-0 border-r border-hairline bg-surface p-4 md:block">
        <div className="ja-skeleton h-8 w-32" />
        <div className="mt-8 space-y-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="ja-skeleton h-8 w-full" />
          ))}
        </div>
      </div>
      <div className="min-w-0 flex-1 space-y-6 p-6 md:p-10">
        <div className="ja-skeleton h-3 w-24" />
        <div className="ja-skeleton h-9 w-56" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="ja-skeleton h-32 rounded-xl" />
          ))}
        </div>
        <div className="ja-skeleton h-64 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
