import { ObjectId } from "mongodb";
import { NextResponse, connection, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/api-auth";

function buildSubjectFilter(rawId: string) {
  const decoded = decodeURIComponent(rawId).trim();
  if (ObjectId.isValid(decoded) && String(new ObjectId(decoded)) === decoded) {
    return {
      $or: [{ _id: new ObjectId(decoded) }, { code: decoded.toUpperCase() }],
    };
  }
  return { code: decoded.toUpperCase() };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ subjectId: string }> }
) {
  await connection();

  try {
    const { subjectId } = await context.params;
    if (!subjectId?.trim()) {
      return NextResponse.json(
        { error: "subjectId is required." },
        { status: 400 }
      );
    }

    const subject = await db
      .collection("subjects")
      .findOne(buildSubjectFilter(subjectId));

    if (!subject) {
      return NextResponse.json(
        { error: "Subject not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ subject }, { status: 200 });
  } catch (err: unknown) {
    console.error("GET /api/subjects/[subjectId] error:", err);
    return NextResponse.json(
      { error: "Failed to fetch subject." },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ subjectId: string }> }
) {
  try {
    const guard = await requireAdmin();
    if (guard.response) return guard.response;

    const { subjectId } = await context.params;
    if (!subjectId?.trim()) {
      return NextResponse.json(
        { error: "subjectId is required." },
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

    const colCode = String(body.col_code ?? "").trim().toUpperCase();
    const uniCode = String(body.uni_code ?? "").trim().toUpperCase();
    const degType = String(body.deg_type ?? "").trim().toUpperCase();
    const degName = String(body.deg_name ?? "").trim().toUpperCase();
    const name = String(body.name ?? "").trim();
    const nicName = String(body.nic_name ?? "").trim().toUpperCase();

    if (!colCode || !degType || !degName || !name || !nicName) {
      return NextResponse.json(
        {
          error:
            "col_code, deg_type, deg_name, name, and nic_name are required.",
        },
        { status: 400 }
      );
    }

    const collection = db.collection("subjects");
    const filter = buildSubjectFilter(subjectId);

    const existing = await collection.findOne(filter);
    if (!existing) {
      return NextResponse.json(
        { error: "Subject not found." },
        { status: 404 }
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
          { error: `Subject code "${nextCode}" is already in use.` },
          { status: 409 }
        );
      }
    }

    const rawIncluded =
      body.included && typeof body.included === "object"
        ? (body.included as Record<string, unknown>)
        : {};

    const updateFields: Record<string, unknown> = {
      code: nextCode,
      col_code: colCode,
      deg_type: degType,
      deg_name: degName,
      name,
      nic_name: nicName,
      included: {
        major: Boolean(rawIncluded.major),
        minor: Boolean(rawIncluded.minor),
        sec: Boolean(rawIncluded.sec),
        voc: Boolean(rawIncluded.voc),
        md: Boolean(rawIncluded.md),
        vac: Boolean(rawIncluded.vac),
      },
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

    return NextResponse.json({ subject: updated }, { status: 200 });
  } catch (err: unknown) {
    console.error("PUT /api/subjects/[subjectId] error:", err);
    return NextResponse.json(
      { error: "Failed to update subject." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ subjectId: string }> }
) {
  try {
    const guard = await requireAdmin();
    if (guard.response) return guard.response;

    const { subjectId } = await context.params;
    if (!subjectId?.trim()) {
      return NextResponse.json(
        { error: "subjectId is required." },
        { status: 400 }
      );
    }

    const deleted = await db
      .collection("subjects")
      .findOneAndDelete(buildSubjectFilter(subjectId));

    if (!deleted) {
      return NextResponse.json(
        { error: "Subject not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: "Subject deleted.", subject: deleted },
      { status: 200 }
    );
  } catch (err: unknown) {
    console.error("DELETE /api/subjects/[subjectId] error:", err);
    return NextResponse.json(
      { error: "Failed to delete subject." },
      { status: 500 }
    );
  }
}