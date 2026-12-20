import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/app/components/footer";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Frequently asked questions about using Jammu Archive to find, preview, and download previous year question papers.",
};

const faqs = [
  {
    question: "What is Jammu Archive?",
    answer:
      "Jammu Archive is a browsable collection of previous year question papers from colleges affiliated with universities in Jammu and Kashmir. Papers are organised by college, subject, semester, academic year, and exam type.",
  },
  {
    question: "Is the archive free to use?",
    answer:
      "Yes. Browsing colleges, filtering papers, previewing them in your browser, and downloading PDFs are all free. Creating an account is optional and only needed if you want a personal dashboard.",
  },
  {
    question: "How do I find my college's papers?",
    answer:
      "Open the Question Papers page, search for your college by name, short code, or location, and select it. You will then see all available papers for that college with filters along the top.",
  },
  {
    question: "Can I preview a paper without downloading it?",
    answer:
      "Yes. Select View on any paper card to open the in-browser reader. You can page through the paper, move to the previous or next paper, and close the reader at any time.",
  },
  {
    question: "How do the subject and exam filters work?",
    answer:
      "You can search by subject name, choose an exam type such as internal or external, pick a subject category like Major, Minor, VAC, SEC, AEC, or MD, and narrow by academic year and semester. Active filters appear as removable tags.",
  },
  {
    question: "Why is one of my papers missing?",
    answer:
      "The archive grows as papers are submitted and catalogued. If a paper is not listed yet, check that the college, year, and filters are correct. If it is still missing, reach out to an administrator so it can be added.",
  },
  {
    question: "I spotted a wrong code or broken link. What should I do?",
    answer:
      "Report it to the archive administrators with the paper name, college code, and what needs correcting. Accurate metadata keeps every student's search results trustworthy.",
  },
  {
    question: "Do I need an account to download papers?",
    answer:
      "No account is required to browse, preview, or download question papers. You only need to sign in if you want access to a dashboard or you are managing the archive as an administrator.",
  },
];

export default function FaqPage() {
  return (
    <main className="min-h-screen">
      <section className="mx-auto max-w-4xl px-6 pb-10 pt-14 sm:pt-20">
        <span className="inline-flex items-center rounded-full border border-hairline bg-surface px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.125px] text-primary">
          FAQ
        </span>
        <h1 className="mt-4 text-4xl font-bold leading-[1.08] tracking-[-0.06rem] text-black sm:text-5xl sm:tracking-[-0.09rem]">
          Questions, answered.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-black-secondary sm:text-lg">
          Everything you need to know about finding, previewing, and
          downloading papers from the archive.
        </p>
      </section>

      <section className="mx-auto max-w-4xl px-6 pb-16">
        <div className="overflow-hidden rounded-xl border border-hairline bg-surface shadow-soft">
          {faqs.map((item, index) => (
            <details
              key={item.question}
              className="group border-b border-hairline last:border-b-0"
              open={index === 0}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-base font-medium text-black marker:hidden hover:bg-canvas-soft/70 sm:px-6">
                <span>{item.question}</span>
                <span
                  aria-hidden="true"
                  className="shrink-0 text-lg leading-none text-black-faint transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <div className="px-5 pb-5 text-sm leading-6 text-black-secondary sm:px-6">
                {item.answer}
              </div>
            </details>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-xl border border-hairline bg-surface p-6 shadow-soft sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-black">
              Still have a question?
            </h2>
            <p className="mt-1 text-sm text-black-secondary">
              Try the archive directly, or read a little more about how it is
              organised.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/pyq"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-active"
            >
              Browse papers
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center rounded-full border border-hairline bg-surface px-4 py-2 text-sm font-medium text-black shadow-soft transition-colors hover:bg-canvas-soft"
            >
              About the archive
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
