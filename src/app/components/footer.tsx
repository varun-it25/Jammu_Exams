import Link from "next/link";

const COPYRIGHT_YEAR = new Date().getFullYear();

const linkGroups = [
  {
    heading: "Explore",
    links: [
      { href: "/pyq", label: "Question Papers" },
      { href: "/about", label: "About the Archive" },
      { href: "/faq", label: "FAQ" },
    ],
  },
  {
    heading: "Account",
    links: [
      { href: "/auth/signin", label: "Sign In" },
      { href: "/auth/signup", label: "Create Account" },
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-canvas-soft">
      <div className="mx-auto max-w-6xl px-6 py-12 sm:py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
          <div className="max-w-sm">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-black"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-black text-xs font-bold text-canvas"
              >
                JA
              </span>
              Jammu Archive
            </Link>
            <p className="mt-3 text-sm leading-6 text-black-secondary">
              A student-friendly archive of previous year question papers for
              colleges across Jammu and Kashmir. Preview in your browser,
              download when you are ready to study.
            </p>
          </div>

          {linkGroups.map((group) => (
            <div key={group.heading}>
              <p className="text-xs font-semibold uppercase tracking-[0.125px] text-black-faint">
                {group.heading}
              </p>
              <ul className="mt-3 space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-black-secondary transition-colors hover:text-black"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-hairline pt-6 text-xs text-black-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {COPYRIGHT_YEAR} Jammu Archive.</p>
          <p>
            Papers belong to their respective universities and colleges, shared
            for study and revision.
          </p>
        </div>
      </div>
    </footer>
  );
}
