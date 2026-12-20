import Link from "next/link";
import SiteFooter from "@/app/components/footer";

const features = [
  {
    title: "Find your college",
    description:
      "Search by college name, short code, or city to jump straight to the papers you need.",
    dot: "bg-sticker-sky",
    marker: "01",
  },
  {
    title: "Filter with precision",
    description:
      "Narrow papers by subject, semester, exam type, course category, or academic year.",
    dot: "bg-sticker-purple",
    marker: "02",
  },
  {
    title: "Preview before you download",
    description:
      "Open any paper in a clean in-browser reader, page through it, then download the PDF.",
    dot: "bg-sticker-green",
    marker: "03",
  },
];

const steps = [
  {
    number: "1",
    title: "Pick a college",
    text: "Browse the college directory or search by name, code, or district.",
    tile: "bg-sticker-sky",
  },
  {
    number: "2",
    title: "Narrow it down",
    text: "Use quick filters for subject, semester, exam type, and year.",
    tile: "bg-sticker-pink",
  },
  {
    number: "3",
    title: "Study the paper",
    text: "Preview the pages inline or download the PDF for offline revision.",
    tile: "bg-sticker-teal",
  },
];

const subjects = [
  { label: "Major", className: "bg-sticker-purple" },
  { label: "Minor", className: "bg-sticker-sky" },
  { label: "VAC", className: "bg-sticker-green" },
  { label: "SEC", className: "bg-sticker-pink" },
  { label: "AEC", className: "bg-sticker-teal" },
  { label: "MD", className: "bg-sticker-orange" },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen">
      {/* Night-band hero */}
      <section className="relative overflow-hidden bg-hero text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-90"
        >
          <span className="absolute left-[8%] top-10 h-3 w-3 rounded-full bg-sticker-pink" />
          <span className="absolute left-[18%] bottom-10 h-2 w-2 rounded-full bg-sticker-sky" />
          <span className="absolute left-[32%] top-1/3 h-1.5 w-1.5 rounded-full bg-white/70" />
          <span className="absolute right-[12%] top-14 h-4 w-4 rounded-full bg-sticker-purple" />
          <span className="absolute right-[24%] bottom-14 h-2.5 w-2.5 rounded-full bg-sticker-green" />
          <span className="absolute right-[7%] bottom-1/3 h-2 w-2 rounded-full bg-sticker-orange" />
          <span className="absolute left-[6%] top-1/2 h-16 w-16 rotate-12 rounded-xl border border-white/15" />
          <span className="absolute right-[9%] top-1/3 hidden h-24 w-24 -rotate-6 rounded-2xl border border-white/10 sm:block" />
          <span className="absolute left-[14%] bottom-8 hidden h-20 w-20 rotate-6 rounded-2xl border border-white/10 md:block" />
        </div>

        <div className="relative mx-auto max-w-6xl px-6 pb-20 pt-16 sm:pb-24 sm:pt-20 lg:pt-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.125px] text-white/90 ring-1 ring-inset ring-white/15">
              Jammu &amp; Kashmir · Previous Year Papers
            </span>

            <h1 className="mt-6 text-4xl font-bold leading-[1.05] tracking-[-0.06rem] sm:text-5xl sm:tracking-[-0.09rem] lg:text-6xl lg:tracking-[-0.13rem]">
              Every past paper,
              <br />
              one calm archive.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-white/80 sm:text-lg">
              Find previous year question papers from colleges across Jammu and
              Kashmir universities — organised by college, subject, semester,
              and year. Preview them in seconds and download what you need.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/pyq"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-base font-medium text-white shadow-soft transition-colors hover:bg-primary-active active:scale-[0.98]"
              >
                Browse question papers
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-base text-background font-medium shadow-soft transition-colors hover:bg-white/90 active:scale-[0.98]"
              >
                About the archive
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/15 pt-6 text-sm">
              <div>
                <dt className="text-white/60">Colleges</dt>
                <dd className="mt-1 font-semibold text-white">
                  Find your campus
                </dd>
              </div>
              <div>
                <dt className="text-white/60">Semesters</dt>
                <dd className="mt-1 font-semibold text-white">1st to 8th</dd>
              </div>
              <div>
                <dt className="text-white/60">Access</dt>
                <dd className="mt-1 font-semibold text-white">Free to browse</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Feature cards */}
      <section className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.125px] text-black-faint">
            Built for exam week
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-[-0.045rem] text-black sm:text-4xl sm:tracking-[-0.0625rem]">
            Less hunting. More studying.
          </h2>
          <p className="mt-3 text-base leading-7 text-black-secondary">
            Everything is arranged the way you actually revise: by college and
            paper, with filters that make sense for university exams.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {features.map((feature) => (
            <article
              key={feature.title}
              className="flex flex-col rounded-xl border border-hairline bg-surface p-6 shadow-soft"
            >
              <div className="flex items-center justify-between">
                <span
                  aria-hidden="true"
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-md ${feature.dot}`}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-white/80" />
                </span>
                <span className="font-mono text-xs text-black-faint">
                  {feature.marker}
                </span>
              </div>
              <h3 className="mt-5 text-lg font-semibold tracking-[-0.015rem] text-black">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-black-secondary">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* How it works + subject chips */}
      <section className="border-y border-hairline bg-surface/60">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 sm:py-20 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.125px] text-black-faint">
              How it works
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.045rem] text-black sm:text-4xl sm:tracking-[-0.0625rem]">
              Three steps to your paper
            </h2>

            <ol className="mt-8 space-y-5">
              {steps.map((step) => (
                <li key={step.number} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${step.tile} text-sm font-bold text-[#1f1e1c]`}
                  >
                    {step.number}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-black">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-black-secondary">
                      {step.text}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl border border-hairline bg-surface p-6 shadow-soft">
            <h3 className="text-lg font-semibold tracking-[-0.015rem] text-black">
              Every course category, in one place
            </h3>
            <p className="mt-2 text-sm leading-6 text-black-secondary">
              Papers are tagged with their subject category so you can filter
              down to exactly what your programme includes.
            </p>

            <ul className="mt-5 flex flex-wrap gap-2">
              {subjects.map((subject) => (
                <li
                  key={subject.label}
                  className="inline-flex items-center gap-2 rounded-full border border-hairline bg-canvas-soft px-3 py-1 text-xs font-medium text-black-secondary"
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${subject.className}`}
                  />
                  {subject.label}
                </li>
              ))}
            </ul>

            <div className="mt-6 border-t border-hairline pt-5">
              <Link
                href="/pyq"
                className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary-active"
              >
                Start browsing papers
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-hairline bg-surface p-8 shadow-soft sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold tracking-[-0.03rem] text-black sm:text-3xl">
              Ready for your next exam?
            </h2>
            <p className="mt-2 text-sm leading-6 text-black-secondary sm:text-base">
              Head to the paper browser and pick your college to see what is
              available.
            </p>
          </div>
          <Link
            href="/pyq"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-base font-medium text-white shadow-soft transition-colors hover:bg-primary-active active:scale-[0.98]"
          >
            Browse question papers
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
