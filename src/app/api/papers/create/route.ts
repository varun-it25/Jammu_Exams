import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/api-auth";

function buildCloudinaryPreviewUrl(fileUrl: string): string {
  if (!fileUrl) return "";
  if (fileUrl.includes("/image/upload/") && !fileUrl.includes("pg_1")) {
    return fileUrl.replace("/image/upload/", "/image/upload/pg_1,f_png/");
  }
  return fileUrl;
}

export async function POST(req: NextRequest) {
  try {
    const guard = await requireAdmin();
    if (guard.response) return guard.response;

    const body = (await req.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!body) {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const subCode = String(body.sub_code ?? "").trim().toUpperCase();
    const colCode = String(body.col_code ?? "").trim().toUpperCase();
    const uniCode = String(body.uni_code ?? "").trim().toUpperCase();
    const semester = String(body.semester ?? "").trim();
    const included = String(body.included ?? "").trim().toLowerCase();
    const examType = String(body.exam_type ?? "").trim().toLowerCase();
    const fileUrl = String(body.file_url ?? "").trim();
    const acdYearNum = Number(body.acd_year);

    if (
      !subCode ||
      !colCode ||
      !semester ||
      !included ||
      !examType ||
      !fileUrl ||
      Number.isNaN(acdYearNum)
    ) {
      return NextResponse.json(
        {
          error:
            "sub_code, col_code, semester, included, exam_type, acd_year, and file_url are required.",
        },
        { status: 400 }
      );
    }

    const collection = db.collection("papers");

    const requestedCode = String(body.code ?? "").trim().toUpperCase();
    let code = requestedCode;
    if (!code) {
      const existingCodes = await collection
        .find({}, { projection: { code: 1 } })
        .toArray();
      let maxNum = 0;
      for (const item of existingCodes) {
        const match = /^PAP(\d+)$/i.exec(String(item.code || "").trim());
        if (match) {
          const parsed = Number.parseInt(match[1], 10);
          if (!Number.isNaN(parsed) && parsed > maxNum) {
            maxNum = parsed;
          }
        }
      }
      code = `PAP${String(maxNum + 1).padStart(3, "0")}`;
    }

    const duplicate = await collection.findOne({ code });
    if (duplicate) {
      return NextResponse.json(
        { error: `Paper with code "${code}" already exists.` },
        { status: 409 }
      );
    }

    let subName = String(body.sub_name ?? "").trim();
    let resolvedUniCode = uniCode;

    if (!subName || !resolvedUniCode) {
      const subjectDoc = await db
        .collection("subjects")
        .findOne({ code: subCode });
      if (subjectDoc) {
        if (!subName && typeof subjectDoc.name === "string") {
          subName = subjectDoc.name;
        }
        if (!resolvedUniCode && typeof subjectDoc.uni_code === "string") {
          resolvedUniCode = subjectDoc.uni_code.trim().toUpperCase();
        }
      }
    }

    const previewUrl =
      String(body.preview_url ?? "").trim() || buildCloudinaryPreviewUrl(fileUrl);

    const downloads = Number.isFinite(Number(body.downloads))
      ? Math.max(0, Math.trunc(Number(body.downloads)))
      : 0;
    const views = Number.isFinite(Number(body.views))
      ? Math.max(0, Math.trunc(Number(body.views)))
      : 0;

    const now = new Date();
    const doc = {
      code,
      sub_code: subCode,
      semester,
      included,
      exam_type: examType,
      acd_year: Math.trunc(acdYearNum),
      file_url: fileUrl,
      preview_url: previewUrl,
      downloads,
      views,
      createdAt: now,
      updatedAt: now,
      col_code: colCode,
      sub_name: subName,
      ...(resolvedUniCode ? { uni_code: resolvedUniCode } : {}),
    };

    const result = await collection.insertOne(doc);
    return NextResponse.json(
      { paper: { ...doc, _id: result.insertedId } },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("POST /api/papers/create error:", err);
    return NextResponse.json(
      { error: "Failed to create paper." },
      { status: 500 }
    );
  }
}