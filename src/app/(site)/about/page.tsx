import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/app/components/footer";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn what Jammu Archive is, who it is for, and how the question paper collection is organised.",
};

const pillars = [
  {
    title: "Organised by college",
    description:
      "Every paper is tied to its college and university so you never have to guess which syllabus applies to you.",
    tile: "bg-sticker-sky",
  },
  {
    title: "Filtered for real exams",
    description:
      "Semester, academic year, exam type, and course category are all searchable — major, minor, VAC, SEC, AEC, and MD.",
    tile: "bg-sticker-purple",
  },
  {
    title: "Preview first, download later",
    description:
      "Papers open in a fast in-browser reader. When you are ready, download the PDF for offline revision.",
    tile: "bg-sticker-green",
  },
];

const audiences = [
  {
    title: "Students",
    text: "Revise with real past papers, understand question patterns, and practise under exam-style constraints.",
  },
  {
    title: "Teachers & tutors",
    text: "Pull previous papers for tutorials, mock tests, and question-paper discussions.",
  },
  {
    title: "Departments",
    text: "Keep a shared, easy-to-browse record of papers across semesters and academic years.",
  },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen">
      <section className="mx-auto max-w-5xl px-6 pb-12 pt-14 sm:pt-20">
        <span className="inline-flex items-center rounded-full border border-hairline bg-surface px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.125px] text-primary">
          About
        </span>
        <h1 className="mt-4 max-w-3xl text-4xl font-bold leading-[1.08] tracking-[-0.06rem] text-black sm:text-5xl sm:tracking-[-0.09rem]">
          A calmer way to find previous year question papers.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-black-secondary sm:text-lg">
          Jammu Archive is a focused, student-friendly library of previous year
          question papers from colleges affiliated with universities in Jammu
          and Kashmir. No clutter, no dead ends — just choose your college and
          get to the paper you need.
        </p>
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-16">
        <div className="grid gap-5 md:grid-cols-3">
          {pillars.map((pillar) => (
            <article
              key={pillar.title}
              className="rounded-xl border border-hairline bg-surface p-6 shadow-soft"
            >
              <span
                aria-hidden="true"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${pillar.tile}`}
              >
                <span className="h-2 w-2 rounded-full bg-white/80" />
              </span>
              <h2 className="mt-4 text-lg font-semibold tracking-[-0.015rem] text-black">
                {pillar.title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-black-secondary">
                {pillar.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-hairline bg-surface/60">
        <div className="mx-auto grid max-w-5xl gap-10 px-6 py-16 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 className="text-3xl font-bold tracking-[-0.045rem] text-black sm:text-4xl sm:tracking-[-0.0625rem]">
              Who it is for
            </h2>
            <p className="mt-3 max-w-xl text-base leading-7 text-black-secondary">
              Whether you are cramming the night before a semester exam or
              preparing a full revision plan, having past papers in one place
              makes a real difference.
            </p>

            <dl className="mt-8 space-y-6">
              {audiences.map((audience) => (
                <div key={audience.title}>
                  <dt className="text-base font-semibold text-black">
                    {audience.title}
                  </dt>
                  <dd className="mt-1 text-sm leading-6 text-black-secondary">
                    {audience.text}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <aside className="h-fit rounded-xl border border-hairline bg-surface p-6 shadow-soft">
            <h2 className="text-lg font-semibold tracking-[-0.015rem] text-black">
              A note on the papers
            </h2>
            <p className="mt-2 text-sm leading-6 text-black-secondary">
              Question papers belong to their respective universities, colleges,
              and departments. They are shared here for study and revision
              purposes.
            </p>
            <p className="mt-3 text-sm leading-6 text-black-secondary">
              If you spot a missing paper, a wrong subject code, or an
              out-of-date entry, let an administrator know so the archive stays
              accurate.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 border-t border-hairline pt-5">
              <Link
                href="/pyq"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-active"
              >
                Browse papers
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/faq"
                className="inline-flex items-center rounded-full border border-hairline bg-surface px-4 py-2 text-sm font-medium text-black shadow-soft transition-colors hover:bg-canvas-soft"
              >
                Read the FAQ
              </Link>
            </div>
          </aside>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
