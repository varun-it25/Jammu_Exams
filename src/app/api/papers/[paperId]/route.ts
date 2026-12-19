import { ObjectId } from "mongodb";
import { NextResponse, connection, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/api-auth";

function buildPaperFilter(rawId: string) {
  const decoded = decodeURIComponent(rawId).trim();
  if (ObjectId.isValid(decoded) && String(new ObjectId(decoded)) === decoded) {
    return {
      $or: [{ _id: new ObjectId(decoded) }, { code: decoded.toUpperCase() }],
    };
  }
  return { code: decoded.toUpperCase() };
}

function buildCloudinaryPreviewUrl(fileUrl: string): string {
  if (!fileUrl) return "";
  if (fileUrl.includes("/image/upload/") && !fileUrl.includes("pg_1")) {
    return fileUrl.replace("/image/upload/", "/image/upload/pg_1,f_png/");
  }
  return fileUrl;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ paperId: string }> }
) {
  await connection();

  try {
    const { paperId } = await context.params;
    if (!paperId?.trim()) {
      return NextResponse.json(
        { error: "paperId is required." },
        { status: 400 }
      );
    }

    const paper = await db
      .collection("papers")
      .findOne(buildPaperFilter(paperId));

    if (!paper) {
      return NextResponse.json({ error: "Paper not found." }, { status: 404 });
    }

    return NextResponse.json({ paper }, { status: 200 });
  } catch (err: unknown) {
    console.error("GET /api/papers/[paperId] error:", err);
    return NextResponse.json(
      { error: "Failed to fetch paper." },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ paperId: string }> }
) {
  try {
    const guard = await requireAdmin();
    if (guard.response) return guard.response;

    const { paperId } = await context.params;
    if (!paperId?.trim()) {
      return NextResponse.json(
        { error: "paperId is required." },
        { status: 400 }
      );
    }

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

    const collection = db.collection("papers");
    const existing = await collection.findOne(buildPaperFilter(paperId));

    if (!existing) {
      return NextResponse.json({ error: "Paper not found." }, { status: 404 });
    }

    const subCode = String(body.sub_code ?? existing.sub_code ?? "")
      .trim()
      .toUpperCase();
    const colCode = String(body.col_code ?? existing.col_code ?? "")
      .trim()
      .toUpperCase();
    const uniCode = String(body.uni_code ?? existing.uni_code ?? "")
      .trim()
      .toUpperCase();
    const semester = String(body.semester ?? existing.semester ?? "").trim();
    const included = String(body.included ?? existing.included ?? "")
      .trim()
      .toLowerCase();
    const examType = String(body.exam_type ?? existing.exam_type ?? "")
      .trim()
      .toLowerCase();
    const fileUrl = String(body.file_url ?? existing.file_url ?? "").trim();
    const acdYearNum =
      body.acd_year !== undefined ? Number(body.acd_year) : Number(existing.acd_year);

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

    const nextCode =
      String(body.code ?? existing.code ?? "").trim().toUpperCase() ||
      String(existing.code);

    if (nextCode !== String(existing.code)) {
      const codeTaken = await collection.findOne({
        code: nextCode,
        _id: { $ne: existing._id },
      });
      if (codeTaken) {
        return NextResponse.json(
          { error: `Paper code "${nextCode}" is already in use.` },
          { status: 409 }
        );
      }
    }

    let subName =
      body.sub_name !== undefined
        ? String(body.sub_name ?? "").trim()
        : String(existing.sub_name ?? "").trim();

    if (!subName || subCode !== String(existing.sub_code)) {
      const subjectDoc = await db
        .collection("subjects")
        .findOne({ code: subCode });
      if (subjectDoc && typeof subjectDoc.name === "string" && !body.sub_name) {
        subName = subjectDoc.name;
      }
    }

    const previewUrl =
      body.preview_url !== undefined
        ? String(body.preview_url ?? "").trim() || buildCloudinaryPreviewUrl(fileUrl)
        : String(existing.preview_url ?? "").trim() ||
          buildCloudinaryPreviewUrl(fileUrl);

    const downloads =
      body.downloads !== undefined && Number.isFinite(Number(body.downloads))
        ? Math.max(0, Math.trunc(Number(body.downloads)))
        : Number(existing.downloads ?? 0);

    const views =
      body.views !== undefined && Number.isFinite(Number(body.views))
        ? Math.max(0, Math.trunc(Number(body.views)))
        : Number(existing.views ?? 0);

    const updateFields: Record<string, unknown> = {
      code: nextCode,
      sub_code: subCode,
      semester,
      included,
      exam_type: examType,
      acd_year: Math.trunc(acdYearNum),
      file_url: fileUrl,
      preview_url: previewUrl,
      downloads,
      views,
      col_code: colCode,
      sub_name: subName,
      updatedAt: new Date(),
    };

    if (uniCode) {
      updateFields.uni_code = uniCode;
    }

    const updated = await collection.findOneAndUpdate(
      { _id: existing._id },
      { $set: updateFields },
      { returnDocument: "after" }
    );

    return NextResponse.json({ paper: updated }, { status: 200 });
  } catch (err: unknown) {
    console.error("PUT /api/papers/[paperId] error:", err);
    return NextResponse.json(
      { error: "Failed to update paper." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ paperId: string }> }
) {
  try {
    const guard = await requireAdmin();
    if (guard.response) return guard.response;

    const { paperId } = await context.params;
    if (!paperId?.trim()) {
      return NextResponse.json(
        { error: "paperId is required." },
        { status: 400 }
      );
    }

    const deleted = await db
      .collection("papers")
      .findOneAndDelete(buildPaperFilter(paperId));

    if (!deleted) {
      return NextResponse.json({ error: "Paper not found." }, { status: 404 });
    }

    return NextResponse.json(
      { message: "Paper deleted.", paper: deleted },
      { status: 200 }
    );
  } catch (err: unknown) {
    console.error("DELETE /api/papers/[paperId] error:", err);
    return NextResponse.json(
      { error: "Failed to delete paper." },
      { status: 500 }
    );
  }
}