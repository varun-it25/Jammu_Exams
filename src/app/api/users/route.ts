import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role")?.trim().toLowerCase() ?? "";
    const search = searchParams.get("search")?.trim() ?? "";

    const filter: Record<string, unknown> = {};

    if (role && role.toUpperCase() !== "ALL") {
      filter.role = role;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const users = await db
      .collection("user")
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json(
      {
        users,
        total: users.length,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    console.error("GET /api/users error:", err);
    return NextResponse.json(
      { error: "Failed to fetch users." },
      { status: 500 }
    );
  }
}