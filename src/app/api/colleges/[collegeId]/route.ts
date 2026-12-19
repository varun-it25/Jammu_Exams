import { NextResponse, connection } from "next/server";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/api-auth";

interface RouteContext {
  params: Promise<{ collegeId: string }>;
}

interface LocationDoc {
  state?: string;
  district?: string;
  area?: string;
  long?: string;
  lat?: string;
}

function normalizeLocationDoc(
  input: unknown,
  fallback?: LocationDoc
): {
  state: string;
  district: string;
  area: string;
  long: string;
  lat: string;
} {
  const base = {
    state: String(fallback?.state ?? "").trim(),
    district: String(fallback?.district ?? "").trim(),
    area: String(fallback?.area ?? "").trim(),
    long: String(fallback?.long ?? "").trim(),
    lat: String(fallback?.lat ?? "").trim(),
  };

  if (input && typeof input === "object") {
    const loc = input as LocationDoc;
    return {
      state: loc.state !== undefined ? String(loc.state).trim() : base.state,
      district:
        loc.district !== undefined ? String(loc.district).trim() : base.district,
      area: loc.area !== undefined ? String(loc.area).trim() : base.area,
      long: loc.long !== undefined ? String(loc.long).trim() : base.long,
      lat: loc.lat !== undefined ? String(loc.lat).trim() : base.lat,
    };
  }

  if (typeof input === "string") {
    const parts = input
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    return {
      ...base,
      area: parts[0] ?? base.area,
      district: parts[1] ?? base.district,
      state: parts[2] ?? base.state,
    };
  }

  return base;
}

function formatLocation(loc: { area: string; district: string }): string {
  return [loc.area, loc.district].filter(Boolean).join(", ");
}

function serializeCollege(doc: Record<string, unknown>) {
  const loc = normalizeLocationDoc(doc.location);
  return {
    _id: String(doc._id),
    code: String(doc.code ?? ""),
    uni_code: String(doc.uni_code ?? ""),
    name: String(doc.name ?? ""),
    nic_name: String(doc.nic_name ?? ""),
    img_url: String(doc.img_url ?? ""),
    location_obj: loc,
    location: formatLocation(loc),
  };
}

function buildFilter(collegeId: string) {
  if (ObjectId.isValid(collegeId)) {
    return {
      $or: [
        { _id: new ObjectId(collegeId) },
        { code: collegeId.toUpperCase() },
      ],
    };
  }
  return { code: collegeId.toUpperCase() };
}

export async function GET(_req: Request, context: RouteContext) {
  await connection();

  try {
    const { collegeId } = await context.params;
    const doc = await db.collection("colleges").findOne(buildFilter(collegeId));

    if (!doc) {
      return NextResponse.json({ error: "College not found" }, { status: 404 });
    }

    return NextResponse.json(serializeCollege(doc), { status: 200 });
  } catch (error) {
    console.error("Failed to fetch college:", error);
    return NextResponse.json(
      { error: "Failed to fetch college" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request, context: RouteContext) {
  try {
    const guard = await requireAdmin();
    if (guard.response) return guard.response;

    const { collegeId } = await context.params;
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const filter = buildFilter(collegeId);
    const existing = await db.collection("colleges").findOne(filter);
    if (!existing) {
      return NextResponse.json({ error: "College not found" }, { status: 404 });
    }

    const updateFields: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (typeof body.code === "string" && body.code.trim()) {
      const nextCode = body.code.trim().toUpperCase();
      const codeConflict = await db.collection("colleges").findOne({
        code: nextCode,
        _id: { $ne: existing._id },
      });
      if (codeConflict) {
        return NextResponse.json(
          { error: `College code "${nextCode}" already exists` },
          { status: 409 }
        );
      }
      updateFields.code = nextCode;
    }

    if (typeof body.uni_code === "string" && body.uni_code.trim()) {
      updateFields.uni_code = body.uni_code.trim().toUpperCase();
    }

    if (typeof body.name === "string" && body.name.trim()) {
      updateFields.name = body.name.trim();
    }

    if (typeof body.nic_name === "string" && body.nic_name.trim()) {
      updateFields.nic_name = body.nic_name.trim();
    }

    if (typeof body.img_url === "string") {
      updateFields.img_url = body.img_url.trim();
    }

    if (body.location !== undefined) {
      const nextLoc = normalizeLocationDoc(
        body.location,
        existing.location as LocationDoc | undefined
      );
      if (!nextLoc.area || !nextLoc.district) {
        return NextResponse.json(
          { error: "location.area and location.district are required" },
          { status: 400 }
        );
      }
      updateFields.location = nextLoc;
    }

    const updated = await db
      .collection("colleges")
      .findOneAndUpdate(
        { _id: existing._id },
        { $set: updateFields },
        { returnDocument: "after" }
      );

    if (!updated) {
      return NextResponse.json({ error: "College not found" }, { status: 404 });
    }

    const serialized = serializeCollege(updated);
    return NextResponse.json(
      { college: serialized, ...serialized },
      { status: 200 }
    );
  } catch (error) {
    console.error("Failed to update college:", error);
    return NextResponse.json(
      { error: "Failed to update college" },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  try {
    const guard = await requireAdmin();
    if (guard.response) return guard.response;

    const { collegeId } = await context.params;
    const filter = buildFilter(collegeId);

    const deleted = await db.collection("colleges").findOneAndDelete(filter);

    if (!deleted) {
      return NextResponse.json({ error: "College not found" }, { status: 404 });
    }

    return NextResponse.json(
      { deleted: true, _id: deleted._id.toString() },
      { status: 200 }
    );
  } catch (error) {
    console.error("Failed to delete college:", error);
    return NextResponse.json(
      { error: "Failed to delete college" },
      { status: 500 }
    );
  }
}

export const PUT = PATCH;