import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

export const instant = false;

export default async function UserProfilePage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/auth/signin");
  }

  const { user } = session;
  const isAdmin = user.role === "admin";
  const initial = (user.name || user.email || "U")
    .trim()
    .charAt(0)
    .toUpperCase();
  const joined = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "—";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/user"
          className="inline-flex items-center gap-1.5 text-sm text-black-muted transition-colors hover:text-black"
        >
          <span aria-hidden="true">←</span>
          Back to dashboard
        </Link>

        <p className="ja-eyebrow mt-6">Account</p>
        <h1 className="ja-page-title mt-1.5">Profile</h1>
        <p className="mt-2 text-sm leading-6 text-black-secondary">
          Your account details and access level in Jammu Archive.
        </p>
      </div>

      <section
        className="ja-card p-6 sm:p-7"
        aria-labelledby="profile-details-heading"
      >
        <h2 id="profile-details-heading" className="sr-only">
          Profile details
        </h2>

        <div className="flex flex-col gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <span
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-black text-xl font-semibold text-canvas"
            >
              {initial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold tracking-[-0.015rem] text-black">
                {user.name || "Unnamed user"}
              </p>
              <p className="truncate text-sm text-black-muted">{user.email}</p>
            </div>
          </div>

          <span className="ja-badge w-fit capitalize">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-sticker-green"
            />
            {user.role ?? "user"}
          </span>
        </div>

        <dl className="grid grid-cols-1 gap-x-8 gap-y-6 pt-6 text-sm sm:grid-cols-2">
          <div>
            <dt className="ja-eyebrow">Full name</dt>
            <dd className="mt-1.5 font-medium text-black">
              {user.name || "—"}
            </dd>
          </div>
          <div>
            <dt className="ja-eyebrow">Email address</dt>
            <dd className="mt-1.5 break-all font-medium text-black">
              {user.email || "—"}
            </dd>
          </div>
          <div>
            <dt className="ja-eyebrow">Access level</dt>
            <dd className="mt-1.5 font-medium capitalize text-black">
              {user.role ?? "user"}
            </dd>
          </div>
          <div>
            <dt className="ja-eyebrow">Member since</dt>
            <dd className="mt-1.5 font-medium text-black">{joined}</dd>
          </div>
        </dl>
      </section>

      <div className="flex flex-wrap items-center gap-2.5">
        <Link href="/pyq" className="ja-btn-primary">
          Browse question papers
          <span aria-hidden="true">→</span>
        </Link>
        <Link href="/user" className="ja-btn-secondary">
          Back to dashboard
        </Link>
        {isAdmin && (
          <Link href="/admin" className="ja-btn-secondary">
            Admin dashboard
          </Link>
        )}
      </div>
    </div>
  );
}
