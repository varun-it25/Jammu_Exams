import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import AdminAnalytics from "@/app/components/admin-analytics";

export const instant = false;

export default async function AdminPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/auth/signin");
  }

  if (session.user.role !== "admin") {
    redirect("/user");
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <p className="ja-eyebrow">Administration</p>
        <h1 className="ja-page-title mt-1.5">Admin Dashboard</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-black-secondary">
          Analytics across papers, downloads, and views. Signed in as{" "}
          <span className="font-medium text-black">{session.user.name}</span> (
          {session.user.role}).
        </p>
      </header>

      <AdminAnalytics />
    </div>
  );
}
