import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/api-auth";

interface LocationInput {
  state?: string;
  district?: string;
  area?: string;
  long?: string;
  lat?: string;
}

function normalizeLocation(input: unknown): {
  doc: {
    state: string;
    district: string;
    area: string;
    long: string;
    lat: string;
  };
  formatted: string;
} {
  if (input && typeof input === "object") {
    const loc = input as LocationInput;
    const doc = {
      state: String(loc.state ?? "").trim(),
      district: String(loc.district ?? "").trim(),
      area: String(loc.area ?? "").trim(),
      long: String(loc.long ?? "").trim(),
      lat: String(loc.lat ?? "").trim(),
    };
    const formatted = [doc.area, doc.district].filter(Boolean).join(", ");
    return { doc, formatted };
  }

  if (typeof input === "string") {
    const parts = input
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const area = parts[0] ?? "";
    const district = parts[1] ?? "";
    const state = parts[2] ?? "Jammu and Kashmir";
    return {
      doc: { state, district, area, long: "", lat: "" },
      formatted: [area, district].filter(Boolean).join(", ") || input.trim(),
    };
  }

  return {
    doc: { state: "", district: "", area: "", long: "", lat: "" },
    formatted: "",
  };
}

async function generateNextCollegeCode(): Promise<string> {
  const existingDocs = await db
    .collection("colleges")
    .find({}, { projection: { code: 1 } })
    .toArray();

  let maxNum = 0;
  for (const doc of existingDocs) {
    const match = /^COL(\d+)$/i.exec(String(doc.code ?? "").trim());
    if (match) {
      const num = Number(match[1]);
      if (!Number.isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  }

  let candidate = `COL${String(maxNum + 1).padStart(3, "0")}`;
  while (await db.collection("colleges").findOne({ code: candidate })) {
    maxNum += 1;
    candidate = `COL${String(maxNum + 1).padStart(3, "0")}`;
  }
  return candidate;
}

export async function POST(req: Request) {
  try {
    const guard = await requireAdmin();
    if (guard.response) return guard.response;

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const providedCode = String(body.code ?? "").trim().toUpperCase();
    const uni_code = String(body.uni_code ?? "").trim().toUpperCase();
    const name = String(body.name ?? "").trim();
    const nic_name = String(body.nic_name ?? "").trim();
    const img_url = String(body.img_url ?? "").trim();

    const { doc: locationDoc, formatted: formattedLocation } = normalizeLocation(
      body.location
    );

    if (!uni_code || !name || !nic_name || !locationDoc.area || !locationDoc.district) {
      return NextResponse.json(
        {
          error:
            "uni_code, name, nic_name, location.area, and location.district are required",
        },
        { status: 400 }
      );
    }

    const code = providedCode || (await generateNextCollegeCode());

    const existing = await db.collection("colleges").findOne({ code });
    if (existing) {
      return NextResponse.json(
        { error: `College with code "${code}" already exists` },
        { status: 409 }
      );
    }

    const now = new Date();
    const docToInsert = {
      code,
      uni_code,
      name,
      nic_name,
      location: locationDoc,
      img_url,
      createdAt: now,
      updatedAt: now,
    };

    const result = await db.collection("colleges").insertOne(docToInsert);

    const college = {
      _id: result.insertedId.toString(),
      code,
      uni_code,
      name,
      nic_name,
      img_url,
      location_obj: locationDoc,
      location: formattedLocation,
    };

    return NextResponse.json({ college, _id: college._id }, { status: 201 });
  } catch (error) {
    console.error("Failed to create college:", error);
    return NextResponse.json(
      { error: "Failed to create college" },
      { status: 500 }
    );
  }
}