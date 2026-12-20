"use client";

import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import SiteFooter from "@/app/components/footer";
import PaperCard, { type Paper } from "@/app/components/paper-card";
import PdfPreviewModal from "@/app/components/pdf-preview-modal";
import PapersSkeleton from "@/app/components/skeletons/papers-skeleton";

const EXAM_TYPES = ["internal", "external"];
const SUBJECT_TYPES = ["VAC", "AEC", "SEC", "MD", "MAJOR", "MINOR"];
const YEARS = ["2026", "2025", "2024", "2023"];
const SEMESTERS = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];

interface QueryUpdates {
  subject?: string;
  examType?: string;
  subjectType?: string;
  year?: string;
  semester?: string;
}

interface ActiveFilterTag {
  key: keyof QueryUpdates;
  label: string;
  onRemove: () => void;
}

function PapersContent() {
  const params = useParams<{ collegeCode: string }>();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const appliedSubject = searchParams.get("subject") ?? "";
  const examType = searchParams.get("examType") || "ALL";
  const subjectType = searchParams.get("subjectType") || "ALL";
  const year = searchParams.get("year") || "ALL";
  const semester = searchParams.get("semester") || "ALL";

  const [subjectInput, setSubjectInput] = useState(appliedSubject);
  const [prevAppliedSubject, setPrevAppliedSubject] = useState(appliedSubject);
  const [activePreviewIndex, setActivePreviewIndex] = useState<number | null>(
    null
  );
  const [papers, setPapers] = useState<Paper[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Keep the search box in sync when the URL changes (browser back/forward,
  // tag removal, reset). Adjusting state during render is the recommended
  // pattern for deriving from props without an extra effect pass.
  if (appliedSubject !== prevAppliedSubject) {
    setPrevAppliedSubject(appliedSubject);
    setSubjectInput(appliedSubject);
  }

  useEffect(() => {
    const controller = new AbortController();
    const code = encodeURIComponent(params.collegeCode || "");
    const query = new URLSearchParams({ page: "1", size: "10" });

    if (appliedSubject.trim()) query.set("subject", appliedSubject.trim());
    if (examType && examType !== "ALL") query.set("examType", examType);
    if (subjectType && subjectType !== "ALL") {
      query.set("subjectType", subjectType);
    }
    if (year && year !== "ALL") query.set("year", year);
    if (semester && semester !== "ALL") query.set("semester", semester);

    async function loadPapers() {
      setLoading(true);
      setError("");

      try {
        const res = await fetch(
          `/api/papers/college/${code}?${query.toString()}`,
          { cache: "no-store", signal: controller.signal }
        );

        if (!res.ok) {
          throw new Error("Failed to load question papers");
        }

        const data: unknown = await res.json();
        if (controller.signal.aborted) return;

        if (Array.isArray(data)) {
          const list = data as Paper[];
          setPapers(list);
          setTotalItems(list.length);
        } else {
          const payload = data as { papers?: Paper[]; total?: number } | null;
          const list = payload?.papers ?? [];
          setPapers(list);
          setTotalItems(payload?.total ?? list.length);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadPapers();
    return () => controller.abort();
  }, [
    params.collegeCode,
    appliedSubject,
    examType,
    subjectType,
    year,
    semester,
  ]);

  const updateUrlParams = useCallback(
    (updates: QueryUpdates) => {
      const next = new URLSearchParams(searchParams.toString());
      next.delete("page");

      const nextSubject =
        updates.subject !== undefined ? updates.subject.trim() : appliedSubject;
      const nextExamType = updates.examType ?? examType;
      const nextSubjectType = updates.subjectType ?? subjectType;
      const nextYear = updates.year ?? year;
      const nextSemester = updates.semester ?? semester;

      if (nextSubject) {
        next.set("subject", nextSubject);
      } else {
        next.delete("subject");
      }

      if (nextExamType && nextExamType !== "ALL") {
        next.set("examType", nextExamType);
      } else {
        next.delete("examType");
      }

      if (nextSubjectType && nextSubjectType !== "ALL") {
        next.set("subjectType", nextSubjectType);
      } else {
        next.delete("subjectType");
      }

      if (nextYear && nextYear !== "ALL") {
        next.set("year", nextYear);
      } else {
        next.delete("year");
      }

      if (nextSemester && nextSemester !== "ALL") {
        next.set("semester", nextSemester);
      } else {
        next.delete("semester");
      }

      const queryString = next.toString();
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
        scroll: false,
      });
    },
    [
      searchParams,
      appliedSubject,
      examType,
      subjectType,
      year,
      semester,
      router,
      pathname,
    ]
  );

  const inputClass = "ja-input min-w-0";

  const trackPaperEvent = useCallback(
    (paperId: string, event: "views" | "downloads") => {
      if (!paperId) return;

      void fetch(`/api/analytics/${event}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paperId }),
        keepalive: true,
      }).catch(() => {
        // Analytics failures should never block viewing or downloading.
      });
    },
    []
  );

  const handleChangePreviewIndex = useCallback(
    (nextIndex: number) => {
      setActivePreviewIndex(nextIndex);
      const paper = papers[nextIndex];
      if (paper?._id) {
        trackPaperEvent(paper._id, "views");
      }
    },
    [papers, trackPaperEvent]
  );

  const handleDownload = useCallback(
    (paper: Paper) => {
      trackPaperEvent(paper._id, "downloads");
    },
    [trackPaperEvent]
  );

  if (loading) {
    return (
      <main className="flex min-h-screen flex-col">
        <div className="flex-1">
          <PapersSkeleton />
        </div>
        <SiteFooter />
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen flex-col">
        <div className="flex-1">
          <div className="mx-auto mt-12 max-w-xl rounded-xl border border-danger-border bg-danger-soft p-6 text-center">
            <p className="font-medium text-danger">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="ja-btn-primary mt-4"
            >
              Retry
            </button>
          </div>
        </div>
        <SiteFooter />
      </main>
    );
  }

  const activeFilters: ActiveFilterTag[] = [];

  if (appliedSubject.trim()) {
    activeFilters.push({
      key: "subject",
      label: `Subject: ${appliedSubject.trim()}`,
      onRemove: () => {
        setSubjectInput("");
        setActivePreviewIndex(null);
        updateUrlParams({ subject: "" });
      },
    });
  }

  if (examType && examType !== "ALL") {
    activeFilters.push({
      key: "examType",
      label: `Exam: ${examType.charAt(0).toUpperCase() + examType.slice(1)}`,
      onRemove: () => {
        setActivePreviewIndex(null);
        updateUrlParams({ examType: "ALL" });
      },
    });
  }

  if (subjectType && subjectType !== "ALL") {
    activeFilters.push({
      key: "subjectType",
      label: `Type: ${subjectType}`,
      onRemove: () => {
        setActivePreviewIndex(null);
        updateUrlParams({ subjectType: "ALL" });
      },
    });
  }

  if (year && year !== "ALL") {
    activeFilters.push({
      key: "year",
      label: `Year: ${year}`,
      onRemove: () => {
        setActivePreviewIndex(null);
        updateUrlParams({ year: "ALL" });
      },
    });
  }

  if (semester && semester !== "ALL") {
    activeFilters.push({
      key: "semester",
      label: `Semester: ${semester} Sem`,
      onRemove: () => {
        setActivePreviewIndex(null);
        updateUrlParams({ semester: "ALL" });
      },
    });
  }

  const handleSearch = () => {
    setActivePreviewIndex(null);
    updateUrlParams({ subject: subjectInput.trim() });
  };

  const handleClearSubject = () => {
    setSubjectInput("");
    setActivePreviewIndex(null);
    updateUrlParams({ subject: "" });
  };

  const handleOpenView = (paper: Paper) => {
    const idx = papers.findIndex((item) => item._id === paper._id);
    setActivePreviewIndex(idx >= 0 ? idx : 0);
    trackPaperEvent(paper._id, "views");
  };

  const resetFilters = () => {
    setSubjectInput("");
    setActivePreviewIndex(null);
    router.replace(pathname, { scroll: false });
  };

  return (
    <main className="flex min-h-screen flex-col">
      <div className="flex-1">
        <div className="mx-auto max-w-5xl px-6 py-10 sm:py-14">
          <Link
            href="/pyq"
            className="mb-5 inline-flex items-center gap-1.5 text-sm text-black-muted transition-colors hover:text-black"
          >
            <span aria-hidden="true">←</span>
            Back to Colleges
          </Link>

          <div className="mb-6">
            <p className="ja-eyebrow">{params.collegeCode}</p>
            <h1 className="mt-2 text-3xl font-bold tracking-[-0.045rem] text-black sm:text-4xl sm:tracking-[-0.0625rem]">
              Question Papers
            </h1>
            <p className="mt-2 text-sm text-black-secondary">
              Showing {papers.length} of {totalItems} matching papers
            </p>
          </div>

          {/* Filters Bar */}
          <div className="mb-4 grid grid-cols-1 gap-3 rounded-xl border border-hairline bg-surface p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-5">
            <div className="flex items-center gap-1.5 sm:col-span-2 lg:col-span-1">
              <div className="relative min-w-0 flex-1">
                <input
                  type="text"
                  value={subjectInput}
                  onChange={(e) => setSubjectInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSearch();
                  }}
                  placeholder="Subject name..."
                  aria-label="Filter by subject name"
                  className={`${inputClass} pr-7`}
                />
                {subjectInput && (
                  <button
                    type="button"
                    onClick={handleClearSubject}
                    aria-label="Clear subject search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-black-faint hover:text-black cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleSearch}
                className="ja-btn-primary shrink-0 px-3"
              >
                Search
              </button>
            </div>

            <select
              value={examType}
              onChange={(e) => {
                setActivePreviewIndex(null);
                updateUrlParams({ examType: e.target.value });
              }}
              aria-label="Filter by exam type"
              className={inputClass}
            >
              <option value="ALL">All Exam Types</option>
              {EXAM_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
            </select>

            <select
              value={subjectType}
              onChange={(e) => {
                setActivePreviewIndex(null);
                updateUrlParams({ subjectType: e.target.value });
              }}
              aria-label="Filter by subject type"
              className={inputClass}
            >
              <option value="ALL">All Subject Types</option>
              {SUBJECT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>

            <select
              value={year}
              onChange={(e) => {
                setActivePreviewIndex(null);
                updateUrlParams({ year: e.target.value });
              }}
              aria-label="Filter by year"
              className={inputClass}
            >
              <option value="ALL">All Years</option>
              {YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>

            <select
              value={semester}
              onChange={(e) => {
                setActivePreviewIndex(null);
                updateUrlParams({ semester: e.target.value });
              }}
              aria-label="Filter by semester"
              className={inputClass}
            >
              <option value="ALL">All Semesters</option>
              {SEMESTERS.map((sem) => (
                <option key={sem} value={sem}>
                  {sem} Sem
                </option>
              ))}
            </select>
          </div>

          {/* Active Filter Tags + Clear All (shown only when >= 1 filter is active) */}
          {activeFilters.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-surface/70 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {activeFilters.map((tag) => (
                  <span
                    key={tag.key}
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                  >
                    <span>{tag.label}</span>
                    <button
                      type="button"
                      onClick={tag.onRemove}
                      aria-label={`Remove ${tag.label}`}
                      className="inline-flex h-4 w-4 items-center justify-center rounded-full transition-colors hover:bg-primary/20 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={resetFilters}
                className="shrink-0 cursor-pointer rounded-lg px-2 py-1 text-xs font-medium text-danger transition-colors hover:bg-danger-soft"
              >
                Clear all
              </button>
            </div>
          )}

          {papers.length === 0 ? (
            <div className="space-y-3 rounded-xl border border-dashed border-hairline bg-surface/50 px-6 py-16 text-center">
              <p className="text-sm text-black-secondary">
                No question papers match your selected filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="ja-btn-primary"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {papers.map((paper) => (
                <PaperCard
                  key={paper._id}
                  paper={paper}
                  onView={handleOpenView}
                  onClick={() => handleOpenView(paper)}
                  onDownload={handleDownload}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <PdfPreviewModal
        papers={papers}
        activeIndex={activePreviewIndex}
        onClose={() => setActivePreviewIndex(null)}
        onChangeIndex={handleChangePreviewIndex}
        onDownload={handleDownload}
      />
      <SiteFooter />
    </main>
  );
}

export default function PapersPage() {
  return (
    <Suspense fallback={<PapersSkeleton />}>
      <PapersContent />
    </Suspense>
  );
}
