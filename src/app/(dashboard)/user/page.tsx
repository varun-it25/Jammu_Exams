import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

export const instant = false;

export default async function UserPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/auth/signin");
  }

  const { user } = session;
  const isAdmin = user.role === "admin";
  const firstName =
    (user.name || "").trim().split(/\s+/)[0] || "there";
  const initial = (user.name || user.email || "U").trim().charAt(0).toUpperCase();
  const joined = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      })
    : null;

  const quickLinks = [
    {
      href: "/pyq",
      title: "Browse question papers",
      description:
        "Search the archive by college, filter by subject, semester, or exam type, and preview before you download.",
      cta: "Open paper browser",
      dot: "bg-sticker-sky",
    },
    {
      href: "/user/profile",
      title: "Your profile",
      description:
        "Review the email, access level, and member-since date attached to your account.",
      cta: "View profile",
      dot: "bg-sticker-purple",
    },
    isAdmin
      ? {
          href: "/admin",
          title: "Admin dashboard",
          description:
            "Open analytics and manage universities, colleges, subjects, and question papers.",
          cta: "Open admin",
          dot: "bg-sticker-green",
        }
      : {
          href: "/about",
          title: "How the archive works",
          description:
            "A short tour of how papers are organised and how to get the most out of filters.",
          cta: "About the archive",
          dot: "bg-sticker-pink",
        },
  ];

  const steps = [
    {
      number: "1",
      title: "Choose your college",
      text: "Open the paper browser and pick your institution from the college directory.",
    },
    {
      number: "2",
      title: "Narrow it down",
      text: "Filter by subject, semester, subject type, exam type, or academic year.",
    },
    {
      number: "3",
      title: "Preview and download",
      text: "Read the PDF inline, page through it, then download it for offline revision.",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Greeting */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="ja-eyebrow">Your workspace</p>
          <h1 className="ja-page-title mt-1.5">Welcome back, {firstName}.</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-black-secondary">
            Pick up where you left off — browse papers for your college, check
            your account, or review how the archive is organised.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/pyq" className="ja-btn-primary">
            Browse papers
            <span aria-hidden="true">→</span>
          </Link>
          <Link href="/user/profile" className="ja-btn-secondary">
            View profile
          </Link>
        </div>
      </header>

      {/* Quick links */}
      <section aria-labelledby="quick-links-heading">
        <h2
          id="quick-links-heading"
          className="mb-3 text-base font-semibold tracking-[-0.015rem] text-black"
        >
          Jump back in
        </h2>

        <div className="grid gap-5 md:grid-cols-3">
          {quickLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="group flex flex-col justify-between gap-6 rounded-xl border border-hairline bg-surface p-6 shadow-soft transition-all duration-200 hover:border-black-faint/40 hover:shadow-elevated"
            >
              <div>
                <span
                  aria-hidden="true"
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${link.dot}`}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-white/85" />
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-[-0.015rem] text-black">
                  {link.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-black-secondary">
                  {link.description}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-hairline pt-3.5 text-sm font-medium text-primary">
                <span>{link.cta}</span>
                <span
                  aria-hidden="true"
                  className="transition-transform group-hover:translate-x-1"
                >
                  →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Getting started + account summary */}
      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <section className="ja-card p-6" aria-labelledby="getting-started-heading">
          <p className="ja-eyebrow">Quick start</p>
          <h2
            id="getting-started-heading"
            className="mt-1.5 text-xl font-bold tracking-[-0.025rem] text-black"
          >
            Getting started
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-black-muted">
            Three steps from opening the archive to saving a paper.
          </p>

          <ol className="mt-6 space-y-5">
            {steps.map((step) => (
              <li key={step.number} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-canvas-soft font-mono text-xs font-semibold text-black-secondary"
                >
                  {step.number}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-black">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-black-secondary">
                    {step.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-6 border-t border-hairline pt-4">
            <Link
              href="/pyq"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary-active"
            >
              Start browsing papers
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>

        <section className="ja-card flex flex-col p-6" aria-labelledby="account-heading">
          <p className="ja-eyebrow">Account</p>
          <h2
            id="account-heading"
            className="mt-1.5 text-xl font-bold tracking-[-0.025rem] text-black"
          >
            Your details
          </h2>

          <div className="mt-5 flex items-center gap-3.5">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-black text-base font-semibold text-canvas"
            >
              {initial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-black">
                {user.name || "Unnamed user"}
              </p>
              <p className="truncate text-xs text-black-muted">
                {user.email}
              </p>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-hairline pt-5 text-sm">
            <div>
              <dt className="ja-eyebrow">Role</dt>
              <dd className="mt-1.5">
                <span className="ja-badge capitalize">{user.role ?? "user"}</span>
              </dd>
            </div>
            <div>
              <dt className="ja-eyebrow">Member since</dt>
              <dd className="mt-1.5 font-medium text-black">
                {joined ?? "—"}
              </dd>
            </div>
          </dl>

          <div className="mt-auto flex flex-wrap gap-2 pt-6">
            <Link href="/user/profile" className="ja-btn-utility">
              View full profile
            </Link>
            {isAdmin && (
              <Link href="/admin" className="ja-btn-utility">
                Admin dashboard
              </Link>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
