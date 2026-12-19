import { NextRequest, NextResponse, connection } from "next/server";
import { db } from "@/lib/db";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeSemester(semParam: string): string[] {
  const cleaned = semParam.trim().toLowerCase();
  if (!cleaned || cleaned === "all") return [];

  const numMatch = cleaned.match(/^([1-8])(st|nd|rd|th)?$/);
  if (!numMatch) return [semParam.trim()];

  const n = numMatch[1];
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
  return Array.from(new Set([n, suffixes[n], semParam.trim()]));
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ collegeCode: string }> }
) {
  await connection();

  try {
    const { collegeCode } = await params;
    const { searchParams } = new URL(request.url);

    const subjectQuery = (searchParams.get("subject") ?? "").trim();
    const examType = (searchParams.get("examType") ?? "").trim();
    const subjectType = (searchParams.get("subjectType") ?? "").trim();
    const year = (searchParams.get("year") ?? "").trim();
    const semester = (searchParams.get("semester") ?? "").trim();

    const conditions: Record<string, unknown>[] = [];

    const trimmedCollegeCode = (collegeCode ?? "").trim();
    if (trimmedCollegeCode && trimmedCollegeCode.toUpperCase() !== "ALL") {
      conditions.push({
        col_code: {
          $regex: `^\\s*${escapeRegex(trimmedCollegeCode)}\\s*$`,
          $options: "i",
        },
      });
    }

    if (examType && examType !== "ALL") {
      conditions.push({
        exam_type: { $regex: `^${escapeRegex(examType)}$`, $options: "i" },
      });
    }

    if (subjectType && subjectType !== "ALL") {
      const escapedType = escapeRegex(subjectType.trim());
      conditions.push({
        included: {
          $regex: `^\\s*${escapedType}\\s*$`,
          $options: "i",
        },
      });
    }

    if (year && year !== "ALL") {
      const numericYear = Number(year);
      conditions.push({
        $or: [
          { acd_year: year },
          ...(Number.isFinite(numericYear) ? [{ acd_year: numericYear }] : []),
        ],
      });
    }

    const semVariants = normalizeSemester(semester);
    if (semVariants.length > 0) {
      const numericSems = semVariants
        .map((v) => Number(v))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 8);

      conditions.push({
        $or: [
          {
            semester: {
              $in: semVariants.map(
                (v) => new RegExp(`^${escapeRegex(v)}$`, "i")
              ),
            },
          },
          ...(numericSems.length > 0 ? [{ semester: { $in: numericSems } }] : []),
        ],
      });
    }

    if (subjectQuery) {
      const regex = new RegExp(escapeRegex(subjectQuery), "i");
      const matchingSubjects = await db
        .collection("subjects")
        .find({ name: regex })
        .project({ code: 1 })
        .toArray();

      const matchedCodes = matchingSubjects
        .map((s) => s.code)
        .filter((c): c is string => Boolean(c));

      conditions.push({
        $or: [
          { sub_name: regex },
          { sub_code: regex },
          { code: regex },
          ...(matchedCodes.length > 0 ? [{ sub_code: { $in: matchedCodes } }] : []),
        ],
      });
    }

    const filter = conditions.length > 0 ? { $and: conditions } : {};

    const rawPapers = await db
      .collection("papers")
      .find(filter)
      .sort({ acd_year: -1, _id: -1 })
      .toArray();

    // Only query `subjects` if any returned paper is missing `sub_name`
    const missingNameSubCodes = Array.from(
      new Set(
        rawPapers
          .filter((p) => !p.sub_name && p.sub_code)
          .map((p) => String(p.sub_code))
      )
    );

    const fallbackSubjects = missingNameSubCodes.length
      ? await db
          .collection("subjects")
          .find({ code: { $in: missingNameSubCodes } })
          .toArray()
      : [];

    const subjectMap = new Map<string, string>(
      fallbackSubjects.map((s) => [String(s.code), String(s.name ?? "")])
    );

    const papers = rawPapers.map((paper) => ({
      _id: paper._id.toString(),
      code: paper.code ?? null,
      col_code: paper.col_code ?? null,
      sub_code: paper.sub_code ?? null,
      sub_name:
        paper.sub_name ??
        (paper.sub_code ? subjectMap.get(String(paper.sub_code)) ?? null : null),
      semester: paper.semester ?? null,
      acd_year: paper.acd_year ?? null,
      included: paper.included ?? null,
      exam_type: paper.exam_type ?? null,
      file_url: paper.file_url ?? null,
      preview_url: paper.preview_url ?? null,
      downloads: Number(paper.downloads ?? 0),
      views: Number(paper.views ?? 0),
      createdAt: paper.createdAt ?? null,
      updatedAt: paper.updatedAt ?? null,
    }));

    return NextResponse.json(
      {
        papers,
        total: papers.length,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Failed to fetch papers:", error);
    return NextResponse.json(
      { error: "Failed to fetch data from database" },
      { status: 500 }
    );
  }
}
