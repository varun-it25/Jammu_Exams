import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/api-auth";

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

    const colCode = String(body.col_code ?? "").trim().toUpperCase();
    const uniCode = String(body.uni_code ?? "").trim().toUpperCase() || undefined;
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

    const requestedCode = String(body.code ?? "").trim().toUpperCase();
    let code = requestedCode;
    if (!code) {
      const existingCodes = await collection
        .find({}, { projection: { code: 1 } })
        .toArray();
      let maxNum = 0;
      for (const item of existingCodes) {
        const match = /^SUB(\d+)$/i.exec(String(item.code || "").trim());
        if (match) {
          const parsed = Number.parseInt(match[1], 10);
          if (!Number.isNaN(parsed) && parsed > maxNum) {
            maxNum = parsed;
          }
        }
      }
      code = `SUB${String(maxNum + 1).padStart(3, "0")}`;
    }

    const duplicate = await collection.findOne({ code });
    if (duplicate) {
      return NextResponse.json(
        { error: `Subject with code "${code}" already exists.` },
        { status: 409 }
      );
    }

    const rawIncluded =
      body.included && typeof body.included === "object"
        ? (body.included as Record<string, unknown>)
        : {};

    const now = new Date();
    const doc = {
      code,
      col_code: colCode,
      ...(uniCode ? { uni_code: uniCode } : {}),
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
      createdAt: now,
      updatedAt: now,
    };

    const result = await collection.insertOne(doc);
    return NextResponse.json(
      { subject: { ...doc, _id: result.insertedId } },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("POST /api/subjects/create error:", err);
    return NextResponse.json(
      { error: "Failed to create subject." },
      { status: 500 }
    );
  }
}