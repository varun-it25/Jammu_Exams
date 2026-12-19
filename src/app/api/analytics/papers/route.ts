import { NextResponse, connection } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/api-auth";

interface GenericDoc {
  [key: string]: unknown;
}

function normalizeCode(value: unknown): string {
  return String(value ?? "").trim().toUpperCase();
}

function normalizeSemesterKey(value: unknown): string {
  const raw = String(value ?? "").trim().toLowerCase();
  const match = raw.match(/^([1-8])(st|nd|rd|th)?$/);
  if (!match) return raw;

  const suffixes: Record<string, string> = {
    "1": "1st",
    "2": "2nd",
    "3": "3rd",
    "4": "4th",
    "5": "5th",
    "6": "6th",
    "7": "7th",
    "8": "8th",
  };
  return suffixes[match[1]] ?? raw;
}

async function getCollectionSafe(
  primaryName: string,
  fallbackName?: string
): Promise<GenericDoc[]> {
  const primaryDocs = await db.collection<GenericDoc>(primaryName).find({}).toArray();
  if (primaryDocs.length > 0 || !fallbackName) {
    return primaryDocs;
  }
  return db.collection<GenericDoc>(fallbackName).find({}).toArray();
}

export async function GET() {
  // Admin analytics are request-time only: they read the session cookie and
  // query MongoDB, so never attempt to prerender them at build time.
  await connection();

  try {
    const guard = await requireAdmin();
    if (guard.response) return guard.response;

    const [papers, uniDocs, collegeDocs, subjectDocs] = await Promise.all([
      db.collection<GenericDoc>("papers").find({}).toArray(),
      getCollectionSafe("universites", "universities"),
      getCollectionSafe("colleges"),
      getCollectionSafe("subjects", "sujects"),
    ]);

    const totalPapers = papers.length;

    const uniCountsMap = new Map<string, number>();
    const collegeCountsMap = new Map<string, number>();
    const subjectCountsMap = new Map<string, number>();

    const years = ["2027", "2026", "2025", "2024", "2023", "2022"];
    const acdYearMap: Record<string, number> = Object.fromEntries(
      years.map((yr) => [yr, 0])
    );

    const subjectTypeKeys = ["major", "minor", "vac", "voc", "aec", "sec", "md"];
    const subjectTypesMap: Record<string, number> = Object.fromEntries(
      subjectTypeKeys.map((k) => [k, 0])
    );

    const examTypeMap: Record<string, number> = {
      internal: 0,
      external: 0,
    };

    const semesterKeys = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];
    const semesterMap: Record<string, number> = Object.fromEntries(
      semesterKeys.map((s) => [s, 0])
    );

    for (const paper of papers) {
      // University paper counts
      const uniCode = normalizeCode(paper.uni_code);
      if (uniCode) {
        uniCountsMap.set(uniCode, (uniCountsMap.get(uniCode) ?? 0) + 1);
      }

      // College paper counts
      const colCode = normalizeCode(paper.col_code);
      if (colCode) {
        collegeCountsMap.set(colCode, (collegeCountsMap.get(colCode) ?? 0) + 1);
      }

      // Subject paper counts
      const subCode = normalizeCode(paper.sub_code);
      if (subCode) {
        subjectCountsMap.set(subCode, (subjectCountsMap.get(subCode) ?? 0) + 1);
      }

      // Academic year paper counts (2027..2022)
      const yrKey = String(paper.acd_year ?? "").trim();
      if (yrKey in acdYearMap) {
        acdYearMap[yrKey] += 1;
      }

      // Subject type paper counts (mapped from `included` field)
      const includedKey = String(paper.included ?? "").trim().toLowerCase();
      if (includedKey in subjectTypesMap) {
        subjectTypesMap[includedKey] += 1;
      }

      // Exam type paper counts
      const examKey = String(paper.exam_type ?? "").trim().toLowerCase();
      if (examKey in examTypeMap) {
        examTypeMap[examKey] += 1;
      }

      // Semester paper counts (1st..8th)
      const semKey = normalizeSemesterKey(paper.semester);
      if (semKey in semesterMap) {
        semesterMap[semKey] += 1;
      }
    }

    const universities = uniDocs.map((u) => {
      const code = String(u.uni_code ?? u.code ?? "").trim();
      const normCode = normalizeCode(code);
      return {
        uni_code: code,
        uni_name: String(u.uni_name ?? u.name ?? ""),
        uni_nic_name: String(u.uni_nic_name ?? u.nic_name ?? u.short_name ?? ""),
        papers: uniCountsMap.get(normCode) ?? 0,
      };
    });

    const colleges = collegeDocs.map((c) => {
      const code = String(c.col_code ?? c.code ?? "").trim();
      const normCode = normalizeCode(code);
      return {
        col_code: code,
        col_name: String(c.col_name ?? c.name ?? ""),
        col_nic_name: String(c.col_nic_name ?? c.nic_name ?? c.short_name ?? ""),
        papers: collegeCountsMap.get(normCode) ?? 0,
      };
    });

    const subjects = subjectDocs.map((s) => {
      const code = String(s.sub_code ?? s.code ?? "").trim();
      const normCode = normalizeCode(code);
      return {
        sub_code: code,
        sub_name: String(s.sub_name ?? s.name ?? ""),
        sub_nic_name: String(s.sub_nic_name ?? s.nic_name ?? s.short_name ?? ""),
        papers: subjectCountsMap.get(normCode) ?? 0,
      };
    });

    return NextResponse.json(
      {
        total_papers: totalPapers,
        universities,
        colleges,
        subjects,
        subject_types: subjectTypesMap,
        exam_type: examTypeMap,
        semester: semesterMap,
        acd_year: acdYearMap,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Failed to aggregate papers analytics:", error);
    return NextResponse.json(
      { error: "Failed to fetch papers analytics" },
      { status: 500 }
    );
  }
}
