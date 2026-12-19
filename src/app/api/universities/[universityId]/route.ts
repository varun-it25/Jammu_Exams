import { NextResponse, connection } from "next/server";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/api-auth";

interface RouteContext {
  params: Promise<{ universityId: string }>;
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

function serializeUniversity(doc: Record<string, unknown>) {
  const loc = normalizeLocationDoc(doc.location);
  return {
    _id: String(doc._id),
    code: String(doc.code ?? ""),
    name: String(doc.name ?? ""),
    nic_name: String(doc.nic_name ?? ""),
    img_url: String(doc.img_url ?? ""),
    established_at:
      typeof doc.established_at === "number" ? doc.established_at : undefined,
    location_obj: loc,
    location: formatLocation(loc),
  };
}

function buildFilter(universityId: string) {
  if (ObjectId.isValid(universityId)) {
    return {
      $or: [
        { _id: new ObjectId(universityId) },
        { code: universityId.toUpperCase() },
      ],
    };
  }
  return { code: universityId.toUpperCase() };
}

export async function GET(_req: Request, context: RouteContext) {
  await connection();

  try {
    const { universityId } = await context.params;
    const doc = await db
      .collection("universities")
      .findOne(buildFilter(universityId));

    if (!doc) {
      return NextResponse.json(
        { error: "University not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(serializeUniversity(doc), { status: 200 });
  } catch (error) {
    console.error("Failed to fetch university:", error);
    return NextResponse.json(
      { error: "Failed to fetch university" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request, context: RouteContext) {
  try {
    const guard = await requireAdmin();
    if (guard.response) return guard.response;

    const { universityId } = await context.params;
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const filter = buildFilter(universityId);
    const existing = await db.collection("universities").findOne(filter);
    if (!existing) {
      return NextResponse.json(
        { error: "University not found" },
        { status: 404 }
      );
    }

    const updateFields: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (typeof body.code === "string" && body.code.trim()) {
      const nextCode = body.code.trim().toUpperCase();
      const codeConflict = await db.collection("universities").findOne({
        code: nextCode,
        _id: { $ne: existing._id },
      });
      if (codeConflict) {
        return NextResponse.json(
          { error: `University code "${nextCode}" already exists` },
          { status: 409 }
        );
      }
      updateFields.code = nextCode;
    }

    if (typeof body.name === "string" && body.name.trim()) {
      updateFields.name = body.name.trim();
    }

    if (typeof body.nic_name === "string" && body.nic_name.trim()) {
      updateFields.nic_name = body.nic_name.trim().toUpperCase();
    }

    if (typeof body.img_url === "string") {
      updateFields.img_url = body.img_url.trim();
    }

    if (body.established_at !== undefined) {
      if (body.established_at === "" || body.established_at === null) {
        updateFields.established_at = null;
      } else {
        const parsedEst = Number(body.established_at);
        if (Number.isNaN(parsedEst)) {
          return NextResponse.json(
            { error: "established_at must be a valid number" },
            { status: 400 }
          );
        }
        updateFields.established_at = parsedEst;
      }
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
      .collection("universities")
      .findOneAndUpdate(
        { _id: existing._id },
        { $set: updateFields },
        { returnDocument: "after" }
      );

    if (!updated) {
      return NextResponse.json(
        { error: "University not found" },
        { status: 404 }
      );
    }

    const serialized = serializeUniversity(updated);
    return NextResponse.json(
      { university: serialized, ...serialized },
      { status: 200 }
    );
  } catch (error) {
    console.error("Failed to update university:", error);
    return NextResponse.json(
      { error: "Failed to update university" },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  try {
    const guard = await requireAdmin();
    if (guard.response) return guard.response;

    const { universityId } = await context.params;
    const filter = buildFilter(universityId);

    const deleted = await db
      .collection("universities")
      .findOneAndDelete(filter);

    if (!deleted) {
      return NextResponse.json(
        { error: "University not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { deleted: true, _id: deleted._id.toString() },
      { status: 200 }
    );
  } catch (error) {
    console.error("Failed to delete university:", error);
    return NextResponse.json(
      { error: "Failed to delete university" },
      { status: 500 }
    );
  }
}

export const PUT = PATCH;