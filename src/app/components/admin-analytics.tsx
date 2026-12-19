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
    barClass: string;
    badgeClass: string;
    accentText: string;
  }
> = {
  papers: {
    label: "Papers",
    totalLabel: "Total Papers",
    barClass: "bg-blue-600 dark:bg-blue-500",
    badgeClass:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800/70",
    accentText: "text-blue-600 dark:text-blue-400",
  },
  downloads: {
    label: "Downloads",
    totalLabel: "Total Downloads",
    barClass: "bg-emerald-600 dark:bg-emerald-500",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800/70",
    accentText: "text-emerald-600 dark:text-emerald-400",
  },
  views: {
    label: "Views",
    totalLabel: "Total Views",
    barClass: "bg-violet-600 dark:bg-violet-500",
    badgeClass:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/70 dark:text-violet-300 dark:border-violet-800/70",
    accentText: "text-violet-600 dark:text-violet-400",
  },
};

function mergeEntities(
  metric: MetricKey,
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

  return Array.from(map.values()).sort((a, b) => b[metric] - a[metric]);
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
    <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">
            {title}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            {subtitle}
          </p>
        </div>
        <span
          className={`px-2.5 py-1 text-xs font-medium rounded-full border ${meta.badgeClass}`}
        >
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
            <div key={entry.key} className="space-y-1">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-medium text-gray-800 dark:text-gray-200 truncate">
                  {entry.label}
                </span>
                <span className="text-gray-600 dark:text-gray-400 tabular-nums shrink-0">
                  <strong className="text-gray-900 dark:text-white font-semibold">
                    {entry.value.toLocaleString()}
                  </strong>{" "}
                  <span className="text-[11px] text-gray-400">({share}%)</span>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${meta.barClass}`}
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
    if (!q) return items;
    return items.filter(
      (item) =>
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.nicName.toLowerCase().includes(q)
    );
  }, [items, query]);

  return (
    <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">
            {title}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Sorted by {METRIC_META[activeMetric].label.toLowerCase()} (high to low)
          </p>
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full sm:w-56 px-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="overflow-x-auto max-h-96 overflow-y-auto rounded-xl border border-gray-100 dark:border-gray-800">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 bg-gray-50 dark:bg-gray-800/90 text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
            <tr>
              <th className="py-2.5 px-3 font-semibold">{codeHeader}</th>
              <th className="py-2.5 px-3 font-semibold">{nameHeader}</th>
              <th className="py-2.5 px-3 font-semibold text-right">Papers</th>
              <th className="py-2.5 px-3 font-semibold text-right">Downloads</th>
              <th className="py-2.5 px-3 font-semibold text-right">Views</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="py-8 px-3 text-center text-gray-500 dark:text-gray-400"
                >
                  No matching records found.
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr
                  key={`${row.code}-${row.name}`}
                  className="hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition"
                >
                  <td className="py-2.5 px-3 font-mono font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    {row.code}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-medium text-gray-900 dark:text-gray-100">
                      {row.name}
                    </div>
                    {row.nicName && (
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {row.nicName}
                      </div>
                    )}
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right tabular-nums ${
                      activeMetric === "papers"
                        ? "font-bold text-blue-600 dark:text-blue-400"
                        : "text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {row.papers.toLocaleString()}
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right tabular-nums ${
                      activeMetric === "downloads"
                        ? "font-bold text-emerald-600 dark:text-emerald-400"
                        : "text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {row.downloads.toLocaleString()}
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right tabular-nums ${
                      activeMetric === "views"
                        ? "font-bold text-violet-600 dark:text-violet-400"
                        : "text-gray-700 dark:text-gray-300"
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
    setLoading(true);
    setError(null);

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

      setData({
        totals: {
          papers: Number(papersJson.total_papers ?? 0),
          downloads: Number(downloadsJson.total_downloads ?? 0),
          views: Number(viewsJson.total_views ?? 0),
        },
        universities: mergeEntities(
          activeMetric,
          papersJson.universities,
          downloadsJson.universities,
          viewsJson.universities,
          "uni_code",
          "uni_name",
          "uni_nic_name"
        ),
        colleges: mergeEntities(
          activeMetric,
          papersJson.colleges,
          downloadsJson.colleges,
          viewsJson.colleges,
          "col_code",
          "col_name",
          "col_nic_name"
        ),
        subjects: mergeEntities(
          activeMetric,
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
  }, [activeMetric]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return (
      <div className="space-y-6 mt-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-900 animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-64 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-900 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mt-6 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-6 text-center space-y-3">
        <p className="text-sm font-medium text-red-700 dark:text-red-400">
          {error || "Unable to load analytics."}
        </p>
        <button
          type="button"
          onClick={loadAnalytics}
          className="px-4 py-2 text-xs font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 transition cursor-pointer"
        >
          Retry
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
    <div className="mt-6 space-y-6">
      {/* Top KPI Cards + Metric Switcher */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(["papers", "downloads", "views"] as MetricKey[]).map((key) => {
          const isSelected = activeMetric === key;
          const meta = METRIC_META[key];

          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveMetric(key)}
              className={`text-left rounded-2xl border p-5 transition cursor-pointer ${
                isSelected
                  ? "border-blue-600 dark:border-blue-500 bg-white dark:bg-gray-900 ring-2 ring-blue-500/20 shadow-sm"
                  : "border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-900/70 hover:border-gray-300 dark:hover:border-gray-700"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {meta.totalLabel}
                </span>
                <span
                  className={`px-2 py-0.5 text-[11px] font-medium rounded-full border ${meta.badgeClass}`}
                >
                  {isSelected ? "Active View" : meta.label}
                </span>
              </div>
              <div
                className={`mt-2 text-3xl font-bold tabular-nums ${meta.accentText}`}
              >
                {data.totals[key].toLocaleString()}
              </div>
            </button>
          );
        })}
      </div>

      {/* Dimension Breakdowns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

      {/* Entity Breakdowns (Stacked flex-col) */}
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
