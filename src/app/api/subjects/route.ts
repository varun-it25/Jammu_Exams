import { NextResponse, connection, type NextRequest } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  await connection();

  try {
    const { searchParams } = new URL(req.url);
    const colCode = searchParams.get("col_code")?.trim().toUpperCase();
    const uniCode = searchParams.get("uni_code")?.trim().toUpperCase();
    const degType = searchParams.get("deg_type")?.trim().toUpperCase();
    const degName = searchParams.get("deg_name")?.trim().toUpperCase();

    const filter: Record<string, string> = {};
    if (colCode) filter.col_code = colCode;
    if (uniCode) filter.uni_code = uniCode;
    if (degType) filter.deg_type = degType;
    if (degName) filter.deg_name = degName;

    const subjects = await db
      .collection("subjects")
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ subjects }, { status: 200 });
  } catch (err: unknown) {
    console.error("GET /api/subjects error:", err);
    return NextResponse.json(
      { error: "Failed to fetch subjects." },
      { status: 500 }
    );
  }
}