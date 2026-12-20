"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type MetricKey = "papers" | "downloads" | "views";

interface EntityBreakdownItem {
  code: string;
  name: string;
  nicName: string;
  papers: number;
  downloads: number;
  views: number;
}

interface RawEntityItem {
  uni_code?: string;
  col_code?: string;
  sub_code?: string;
  uni_name?: string;
  col_name?: string;
  sub_name?: string;
  uni_nic_name?: string;
  col_nic_name?: string;
  sub_nic_name?: string;
  papers?: number;
  downloads?: number;
  views?: number;
}

interface AnalyticsApiPayload {
  total_papers?: number;
  total_downloads?: number;
  total_views?: number;
  universities?: RawEntityItem[];
  colleges?: RawEntityItem[];
  subjects?: RawEntityItem[];
  acd_year?: Record<string, number>;
  subject_types?: Record<string, number>;
  exam_type?: Record<string, number>;
  semester?: Record<string, number>;
}

interface CombinedAnalyticsData {
  totals: Record<MetricKey, number>;
  universities: EntityBreakdownItem[];
  colleges: EntityBreakdownItem[];
  subjects: EntityBreakdownItem[];
  acdYear: Record<MetricKey, Record<string, number>>;
  subjectTypes: Record<MetricKey, Record<string, number>>;
  examType: Record<MetricKey, Record<string, number>>;
  semester: Record<MetricKey, Record<string, number>>;
}

const YEARS = ["2027", "2026", "2025", "2024", "2023", "2022"];
const SUBJECT_TYPES = ["major", "minor", "vac", "voc", "aec", "sec", "md"];
const EXAM_TYPES = ["internal", "external"];
const SEMESTERS = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];

const METRIC_META: Record<
  MetricKey,
  {
    label: string;
    totalLabel: string;
    dot: string;
  }
> = {
  papers: {
    label: "Papers",
    totalLabel: "Total papers",
    dot: "bg-sticker-sky",
  },
  downloads: {
    label: "Downloads",
    totalLabel: "Total downloads",
    dot: "bg-sticker-green",
  },
  views: {
    label: "Views",
    totalLabel: "Total views",
    dot: "bg-sticker-purple",
  },
};

function mergeEntities(
  papersList: RawEntityItem[] = [],
  downloadsList: RawEntityItem[] = [],
  viewsList: RawEntityItem[] = [],
  idField: "uni_code" | "col_code" | "sub_code",
  nameField: "uni_name" | "col_name" | "sub_name",
  nicField: "uni_nic_name" | "col_nic_name" | "sub_nic_name"
): EntityBreakdownItem[] {
  const map = new Map<string, EntityBreakdownItem>();

  const ingest = (items: RawEntityItem[], targetMetric: MetricKey) => {
    for (const item of items) {
      const code = String(item[idField] ?? "").trim();
      const key =
        code.toUpperCase() || String(item[nameField] ?? "").trim().toUpperCase();
      if (!key) continue;

      const existing = map.get(key) ?? {
        code: code || "—",
        name: String(item[nameField] ?? "").trim() || code || "Unnamed",
        nicName: String(item[nicField] ?? "").trim(),
        papers: 0,
        downloads: 0,
        views: 0,
      };

      if (!existing.name && item[nameField]) {
        existing.name = String(item[nameField]).trim();
      }
      if (!existing.nicName && item[nicField]) {
        existing.nicName = String(item[nicField]).trim();
      }

      const value = Number(item[targetMetric] ?? 0);
      existing[targetMetric] = Number.isFinite(value) ? value : 0;

      map.set(key, existing);
    }
  };

  ingest(papersList, "papers");
  ingest(downloadsList, "downloads");
  ingest(viewsList, "views");

  return Array.from(map.values());
}

function normalizeBucketMap(
  keys: string[],
  source?: Record<string, number>
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const key of keys) {
    const val = Number(source?.[key] ?? 0);
    out[key] = Number.isFinite(val) ? val : 0;
  }
  return out;
}

interface BreakdownCardProps {
  title: string;
  subtitle: string;
  entries: Array<{ key: string; label: string; value: number }>;
  metric: MetricKey;
  totalForMetric: number;
}

function BreakdownCard({
  title,
  subtitle,
  entries,
  metric,
  totalForMetric,
}: BreakdownCardProps) {
  const maxVal = Math.max(1, ...entries.map((e) => e.value));
  const meta = METRIC_META[metric];

  return (
    <section className="ja-card p-5">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold tracking-[-0.015rem] text-black">
            {title}
          </h3>
          <p className="mt-0.5 text-xs text-black-muted">{subtitle}</p>
        </div>
        <span className="ja-badge shrink-0">
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${meta.dot}`}
          />
          {meta.label}
        </span>
      </div>

      <div className="space-y-3">
        {entries.map((entry) => {
          const pct = Math.round((entry.value / maxVal) * 100);
          const share =
            totalForMetric > 0
              ? ((entry.value / totalForMetric) * 100).toFixed(1)
              : "0.0";

          return (
            <div key={entry.key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-medium text-black-secondary">
                  {entry.label}
                </span>
                <span className="shrink-0 tabular-nums text-black-muted">
                  <strong className="font-semibold text-black">
                    {entry.value.toLocaleString()}
                  </strong>{" "}
                  <span className="text-[11px] text-black-faint">({share}%)</span>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-hairline/60">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${entry.value > 0 ? Math.max(pct, 3) : 0}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

interface EntityTableCardProps {
  title: string;
  codeHeader: string;
  nameHeader: string;
  items: EntityBreakdownItem[];
  activeMetric: MetricKey;
  searchPlaceholder: string;
}

function EntityTableCard({
  title,
  codeHeader,
  nameHeader,
  items,
  activeMetric,
  searchPlaceholder,
}: EntityTableCardProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchesQuery = (item: EntityBreakdownItem) =>
      item.code.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.nicName.toLowerCase().includes(q);

    const searched = q ? items.filter(matchesQuery) : items;
    return [...searched].sort(
      (a, b) => b[activeMetric] - a[activeMetric]
    );
  }, [items, query, activeMetric]);

  return (
    <section className="ja-card flex flex-col p-5">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h3 className="text-base font-semibold tracking-[-0.015rem] text-black">
            {title}
          </h3>
          <p className="mt-0.5 text-xs text-black-muted">
            Sorted by {METRIC_META[activeMetric].label.toLowerCase()} (high to
            low)
          </p>
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          className="ja-input w-full sm:w-56"
        />
      </div>

      <div className="max-h-96 overflow-y-auto overflow-x-auto rounded-lg border border-hairline">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 border-b border-hairline bg-canvas-soft/95 text-[11px] font-semibold uppercase tracking-[0.125px] text-black-faint backdrop-blur">
            <tr>
              <th className="px-3 py-2.5">{codeHeader}</th>
              <th className="px-3 py-2.5">{nameHeader}</th>
              <th className="px-3 py-2.5 text-right">Papers</th>
              <th className="px-3 py-2.5 text-right">Downloads</th>
              <th className="px-3 py-2.5 text-right">Views</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-3 py-10 text-center text-sm text-black-muted"
                >
                  No matching records found.
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr
                  key={`${row.code}-${row.name}`}
                  className="transition-colors hover:bg-canvas-soft/70"
                >
                  <td className="whitespace-nowrap px-3 py-2.5 font-mono font-medium text-black-muted">
                    {row.code}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium text-black">{row.name}</div>
                    {row.nicName && (
                      <div className="mt-0.5 text-[11px] text-black-faint">
                        {row.nicName}
                      </div>
                    )}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right tabular-nums ${
                      activeMetric === "papers"
                        ? "font-semibold text-black"
                        : "text-black-muted"
                    }`}
                  >
                    {row.papers.toLocaleString()}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right tabular-nums ${
                      activeMetric === "downloads"
                        ? "font-semibold text-black"
                        : "text-black-muted"
                    }`}
                  >
                    {row.downloads.toLocaleString()}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right tabular-nums ${
                      activeMetric === "views"
                        ? "font-semibold text-black"
                        : "text-black-muted"
                    }`}
                  >
                    {row.views.toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function AdminAnalytics() {
  const [activeMetric, setActiveMetric] = useState<MetricKey>("papers");
  const [data, setData] = useState<CombinedAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    try {
      const [papersRes, downloadsRes, viewsRes] = await Promise.all([
        fetch("/api/analytics/papers", { cache: "no-store" }),
        fetch("/api/analytics/downloads", { cache: "no-store" }),
        fetch("/api/analytics/views", { cache: "no-store" }),
      ]);

      if (!papersRes.ok || !downloadsRes.ok || !viewsRes.ok) {
        const failed = [
          !papersRes.ok ? `/api/analytics/papers (${papersRes.status})` : null,
          !downloadsRes.ok
            ? `/api/analytics/downloads (${downloadsRes.status})`
            : null,
          !viewsRes.ok ? `/api/analytics/views (${viewsRes.status})` : null,
        ]
          .filter(Boolean)
          .join(", ");
        throw new Error(`Failed endpoints: ${failed}`);
      }

      const [papersJson, downloadsJson, viewsJson]: [
        AnalyticsApiPayload,
        AnalyticsApiPayload,
        AnalyticsApiPayload,
      ] = await Promise.all([
        papersRes.json(),
        downloadsRes.json(),
        viewsRes.json(),
      ]);

      setError(null);
      setData({
        totals: {
          papers: Number(papersJson.total_papers ?? 0),
          downloads: Number(downloadsJson.total_downloads ?? 0),
          views: Number(viewsJson.total_views ?? 0),
        },
        universities: mergeEntities(
          papersJson.universities,
          downloadsJson.universities,
          viewsJson.universities,
          "uni_code",
          "uni_name",
          "uni_nic_name"
        ),
        colleges: mergeEntities(
          papersJson.colleges,
          downloadsJson.colleges,
          viewsJson.colleges,
          "col_code",
          "col_name",
          "col_nic_name"
        ),
        subjects: mergeEntities(
          papersJson.subjects,
          downloadsJson.subjects,
          viewsJson.subjects,
          "sub_code",
          "sub_name",
          "sub_nic_name"
        ),
        acdYear: {
          papers: normalizeBucketMap(YEARS, papersJson.acd_year),
          downloads: normalizeBucketMap(YEARS, downloadsJson.acd_year),
          views: normalizeBucketMap(YEARS, viewsJson.acd_year),
        },
        subjectTypes: {
          papers: normalizeBucketMap(SUBJECT_TYPES, papersJson.subject_types),
          downloads: normalizeBucketMap(
            SUBJECT_TYPES,
            downloadsJson.subject_types
          ),
          views: normalizeBucketMap(SUBJECT_TYPES, viewsJson.subject_types),
        },
        examType: {
          papers: normalizeBucketMap(EXAM_TYPES, papersJson.exam_type),
          downloads: normalizeBucketMap(EXAM_TYPES, downloadsJson.exam_type),
          views: normalizeBucketMap(EXAM_TYPES, viewsJson.exam_type),
        },
        semester: {
          papers: normalizeBucketMap(SEMESTERS, papersJson.semester),
          downloads: normalizeBucketMap(SEMESTERS, downloadsJson.semester),
          views: normalizeBucketMap(SEMESTERS, viewsJson.semester),
        },
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load analytics data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const retryLoad = useCallback(() => {
    setLoading(true);
    setError(null);
    void loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadAnalytics();
    });
  }, [loadAnalytics]);

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading analytics">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="ja-card animate-pulse space-y-4 p-5">
              <div className="ja-skeleton h-3 w-24" />
              <div className="ja-skeleton h-8 w-28" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="ja-card animate-pulse space-y-4 p-5">
              <div className="ja-skeleton h-4 w-40" />
              {[1, 2, 3].map((row) => (
                <div key={row} className="space-y-1.5">
                  <div className="ja-skeleton h-3 w-full" />
                  <div className="ja-skeleton h-1.5 w-full" />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="ja-card animate-pulse space-y-4 p-5">
          <div className="ja-skeleton h-4 w-32" />
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="ja-skeleton h-8 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="ja-card flex flex-col items-center gap-3 px-6 py-14 text-center">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-danger-border bg-danger-soft text-danger"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"
            />
          </svg>
        </span>
        <p className="text-base font-semibold text-black">
          Unable to load analytics
        </p>
        <p className="max-w-md text-sm leading-6 text-black-muted">
          {error || "Something went wrong while fetching analytics data."}
        </p>
        <button type="button" onClick={retryLoad} className="ja-btn-primary mt-2">
          Try again
        </button>
      </div>
    );
  }

  const currentTotal = data.totals[activeMetric];

  const yearEntries = YEARS.map((yr) => ({
    key: yr,
    label: yr,
    value: data.acdYear[activeMetric][yr] ?? 0,
  }));

  const subjectTypeEntries = SUBJECT_TYPES.map((st) => ({
    key: st,
    label: st.toUpperCase(),
    value: data.subjectTypes[activeMetric][st] ?? 0,
  }));

  const examTypeEntries = EXAM_TYPES.map((et) => ({
    key: et,
    label: et.charAt(0).toUpperCase() + et.slice(1),
    value: data.examType[activeMetric][et] ?? 0,
  }));

  const semesterEntries = SEMESTERS.map((sem) => ({
    key: sem,
    label: `${sem} Semester`,
    value: data.semester[activeMetric][sem] ?? 0,
  }));

  return (
    <div className="space-y-6">
      {/* KPI cards + metric switcher */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {(["papers", "downloads", "views"] as MetricKey[]).map((key) => {
          const isSelected = activeMetric === key;
          const meta = METRIC_META[key];

          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveMetric(key)}
              aria-pressed={isSelected}
              className={`cursor-pointer rounded-xl border bg-surface p-5 text-left transition-all ${
                isSelected
                  ? "border-primary/50 shadow-soft ring-2 ring-primary/15"
                  : "border-hairline shadow-soft hover:border-black-faint/40 hover:shadow-elevated"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.125px] text-black-muted">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${meta.dot}`}
                  />
                  {meta.totalLabel}
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                    isSelected
                      ? "border-primary/20 bg-primary/10 text-primary"
                      : "border-hairline bg-canvas-soft text-black-muted"
                  }`}
                >
                  {isSelected ? "Active view" : meta.label}
                </span>
              </div>
              <div className="mt-2.5 text-3xl font-bold tracking-[-0.045rem] text-black tabular-nums">
                {data.totals[key].toLocaleString()}
              </div>
            </button>
          );
        })}
      </div>

      {/* Dimension breakdowns */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <BreakdownCard
          title="Academic Year Breakdown"
          subtitle="Distribution across 2022–2027"
          entries={yearEntries}
          metric={activeMetric}
          totalForMetric={currentTotal}
        />

        <BreakdownCard
          title="Subject Type Breakdown"
          subtitle="Distribution across included types (major, minor, vac, voc, aec, sec, md)"
          entries={subjectTypeEntries}
          metric={activeMetric}
          totalForMetric={currentTotal}
        />

        <BreakdownCard
          title="Exam Type Breakdown"
          subtitle="Internal vs. External examinations"
          entries={examTypeEntries}
          metric={activeMetric}
          totalForMetric={currentTotal}
        />

        <BreakdownCard
          title="Semester Breakdown"
          subtitle="Distribution across 1st to 8th semester"
          entries={semesterEntries}
          metric={activeMetric}
          totalForMetric={currentTotal}
        />
      </div>

      {/* Entity breakdowns */}
      <div className="flex flex-col gap-6">
        <EntityTableCard
          title="Universities"
          codeHeader="Uni Code"
          nameHeader="University"
          items={data.universities}
          activeMetric={activeMetric}
          searchPlaceholder="Search university..."
        />

        <EntityTableCard
          title="Colleges"
          codeHeader="Col Code"
          nameHeader="College"
          items={data.colleges}
          activeMetric={activeMetric}
          searchPlaceholder="Search college..."
        />

        <EntityTableCard
          title="Subjects"
          codeHeader="Sub Code"
          nameHeader="Subject"
          items={data.subjects}
          activeMetric={activeMetric}
          searchPlaceholder="Search subject..."
        />
      </div>
    </div>
  );
}
