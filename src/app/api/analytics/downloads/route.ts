import { ObjectId } from "mongodb";
import { NextResponse, connection, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/api-auth";

interface GenericDoc {
  [key: string]: unknown;
}

function toDownloadCount(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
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

function buildPaperFilter(rawId: string): Record<string, unknown> {
  const decoded = decodeURIComponent(rawId).trim();
  if (ObjectId.isValid(decoded) && String(new ObjectId(decoded)) === decoded) {
    return {
      $or: [{ _id: new ObjectId(decoded) }, { code: decoded.toUpperCase() }],
    };
  }
  return { code: decoded.toUpperCase() };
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

    let totalDownloads = 0;

    const uniDownloadsMap = new Map<string, number>();
    const collegeDownloadsMap = new Map<string, number>();
    const subjectDownloadsMap = new Map<string, number>();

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
      const dl = toDownloadCount(paper.downloads);
      totalDownloads += dl;

      // University downloads
      const uniCode = normalizeCode(paper.uni_code);
      if (uniCode) {
        uniDownloadsMap.set(uniCode, (uniDownloadsMap.get(uniCode) ?? 0) + dl);
      }

      // College downloads
      const colCode = normalizeCode(paper.col_code);
      if (colCode) {
        collegeDownloadsMap.set(colCode, (collegeDownloadsMap.get(colCode) ?? 0) + dl);
      }

      // Subject downloads
      const subCode = normalizeCode(paper.sub_code);
      if (subCode) {
        subjectDownloadsMap.set(subCode, (subjectDownloadsMap.get(subCode) ?? 0) + dl);
      }

      // Academic year downloads (2027..2022)
      const yrKey = String(paper.acd_year ?? "").trim();
      if (yrKey in acdYearMap) {
        acdYearMap[yrKey] += dl;
      }

      // Subject type downloads (mapped from `included` field)
      const includedKey = String(paper.included ?? "").trim().toLowerCase();
      if (includedKey in subjectTypesMap) {
        subjectTypesMap[includedKey] += dl;
      }

      // Exam type downloads
      const examKey = String(paper.exam_type ?? "").trim().toLowerCase();
      if (examKey in examTypeMap) {
        examTypeMap[examKey] += dl;
      }

      // Semester downloads (1st..8th)
      const semKey = normalizeSemesterKey(paper.semester);
      if (semKey in semesterMap) {
        semesterMap[semKey] += dl;
      }
    }

    const universities = uniDocs.map((u) => {
      const code = String(u.uni_code ?? u.code ?? "").trim();
      const normCode = normalizeCode(code);
      return {
        uni_code: code,
        uni_name: String(u.uni_name ?? u.name ?? ""),
        uni_nic_name: String(u.uni_nic_name ?? u.nic_name ?? u.short_name ?? ""),
        downloads: uniDownloadsMap.get(normCode) ?? 0,
      };
    });

    const colleges = collegeDocs.map((c) => {
      const code = String(c.col_code ?? c.code ?? "").trim();
      const normCode = normalizeCode(code);
      return {
        col_code: code,
        col_name: String(c.col_name ?? c.name ?? ""),
        col_nic_name: String(c.col_nic_name ?? c.nic_name ?? c.short_name ?? ""),
        downloads: collegeDownloadsMap.get(normCode) ?? 0,
      };
    });

    const subjects = subjectDocs.map((s) => {
      const code = String(s.sub_code ?? s.code ?? "").trim();
      const normCode = normalizeCode(code);
      return {
        sub_code: code,
        sub_name: String(s.sub_name ?? s.name ?? ""),
        sub_nic_name: String(s.sub_nic_name ?? s.nic_name ?? s.short_name ?? ""),
        downloads: subjectDownloadsMap.get(normCode) ?? 0,
      };
    });

    return NextResponse.json(
      {
        total_downloads: totalDownloads,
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
    console.error("Failed to aggregate downloads:", error);
    return NextResponse.json(
      { error: "Failed to fetch downloads analytics" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  await connection();

  try {
    const body = (await req.json().catch(() => null)) as {
      paperId?: unknown;
      id?: unknown;
    } | null;

    const rawId = String(body?.paperId ?? body?.id ?? "").trim();
    if (!rawId) {
      return NextResponse.json(
        { error: "paperId is required." },
        { status: 400 }
      );
    }

    const paper = await db.collection("papers").findOneAndUpdate(
      buildPaperFilter(rawId),
      { $inc: { downloads: 1 } },
      { returnDocument: "after", projection: { downloads: 1 } }
    );

    if (!paper) {
      return NextResponse.json({ error: "Paper not found." }, { status: 404 });
    }

    return NextResponse.json(
      { downloads: Number(paper.downloads ?? 0) },
      { status: 200 }
    );
  } catch (error) {
    console.error("Failed to record paper download:", error);
    return NextResponse.json(
      { error: "Failed to record download." },
      { status: 500 }
    );
  }
}
