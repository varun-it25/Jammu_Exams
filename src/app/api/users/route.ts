import { ObjectId } from "mongodb";
import { NextResponse, connection, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/api-auth";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(req: NextRequest) {
  await connection();

  const guard = await requireAdmin();
  if (guard.response) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role")?.trim().toLowerCase() ?? "";
    const search = searchParams.get("search")?.trim() ?? "";
    const id = searchParams.get("id")?.trim() ?? "";
    const email = searchParams.get("email")?.trim().toLowerCase() ?? "";

    const filter: Record<string, unknown> = {};

    if (role && role.toUpperCase() !== "ALL") {
      filter.role = role;
    }

    if (id) {
      const validObjectId = ObjectId.isValid(id) && String(new ObjectId(id)) === id;
      filter.$or = validObjectId
        ? [{ _id: new ObjectId(id) }, { id }]
        : [{ id }];
    } else if (email) {
      filter.email = email;
    } else if (search) {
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
