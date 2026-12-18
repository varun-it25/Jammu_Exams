"use client";

import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import PaperCard from "@/app/components/paper-card";
import PdfPreviewModal from "@/app/components/pdf-preview-modal";
import PapersSkeleton from "@/app/components/skeletons/papers-skeleton";
import { useGetPapers } from "@/app/hooks/paper.hook";
import type { Paper } from "@/app/types/paper.type";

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

export default function PapersPage() {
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
  const [activePreviewIndex, setActivePreviewIndex] = useState<number | null>(
    null
  );

  useEffect(() => {
    setSubjectInput(appliedSubject);
  }, [appliedSubject]);

  const { loading, data, error } = useGetPapers(params.collegeCode, {
    subject: appliedSubject,
    examType,
    subjectType,
    year,
    semester,
  });

  const papers: Paper[] = Array.isArray(data) ? data : data?.papers ?? [];
  const totalItems: number = Array.isArray(data)
    ? papers.length
    : data?.total ?? papers.length;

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

  if (loading) return <PapersSkeleton />;

  if (error) {
    return (
      <div className="max-w-xl mx-auto mt-12 p-6 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-center">
        <p className="text-red-600 dark:text-red-400 font-medium">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 text-sm font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 transition"
        >
          Retry
        </button>
      </div>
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
  };

  const resetFilters = () => {
    setSubjectInput("");
    setActivePreviewIndex(null);
    router.replace(pathname, { scroll: false });
  };

  return (
    <div className="w-full h-full overflow-auto">
      <div className="max-w-5xl mx-auto p-6">
        <Link
          href="/pyq"
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white mb-4 transition"
        >
          ← Back to Colleges
        </Link>

        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Question Papers
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Showing {papers.length} of {totalItems} matching papers
          </p>
        </div>

        {/* Filters Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-4 p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
          <div className="flex items-center gap-1.5 sm:col-span-2 lg:col-span-1">
            <div className="relative flex-1 min-w-0">
              <input
                type="text"
                value={subjectInput}
                onChange={(e) => setSubjectInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSearch();
                }}
                placeholder="Subject name..."
                className="w-full min-w-0 pr-7 pl-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {subjectInput && (
                <button
                  type="button"
                  onClick={handleClearSubject}
                  aria-label="Clear subject search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleSearch}
              className="shrink-0 px-3 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition cursor-pointer"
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
            className="px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            className="px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            className="px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            className="px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/60">
            <div className="flex flex-wrap items-center gap-2">
              {activeFilters.map((tag) => (
                <span
                  key={tag.key}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200/80 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800/70"
                >
                  <span>{tag.label}</span>
                  <button
                    type="button"
                    onClick={tag.onRemove}
                    aria-label={`Remove ${tag.label}`}
                    className="inline-flex items-center justify-center w-4 h-4 rounded-full hover:bg-blue-200/80 dark:hover:bg-blue-800/70 transition cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 px-2 py-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 transition cursor-pointer shrink-0"
            >
              Clear all
            </button>
          </div>
        )}

        {papers.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-gray-300 dark:border-gray-800 rounded-xl space-y-3">
            <p className="text-gray-500 dark:text-gray-400">
              No question papers match your selected filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {papers.map((paper) => (
              <PaperCard
                key={paper._id}
                paper={paper}
                onView={handleOpenView}
                onClick={() => handleOpenView(paper)}
              />
            ))}
          </div>
        )}
      </div>

      <PdfPreviewModal
        papers={papers}
        activeIndex={activePreviewIndex}
        onClose={() => setActivePreviewIndex(null)}
        onChangeIndex={setActivePreviewIndex}
      />
    </div>
  );
}
