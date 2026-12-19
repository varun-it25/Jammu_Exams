import { ObjectId } from "mongodb";
import { NextResponse, connection, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/api-auth";

function buildUserFilter(rawId: string): Record<string, unknown> {
  const decoded = decodeURIComponent(rawId).trim();
  if (ObjectId.isValid(decoded) && String(new ObjectId(decoded)) === decoded) {
    return {
      $or: [{ _id: new ObjectId(decoded) }, { id: decoded }],
    };
  }
  return { id: decoded };
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  await connection();

  const guard = await requireAdmin();
  if (guard.response) return guard.response;

  try {
    const { userId } = await context.params;
    if (!userId?.trim()) {
      return NextResponse.json(
        { error: "userId is required." },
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

    const collection = db.collection("user");
    const existing = await collection.findOne(buildUserFilter(userId));

    if (!existing) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const updateFields: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name) {
        return NextResponse.json(
          { error: "Name cannot be empty." },
          { status: 400 }
        );
      }
      updateFields.name = name;
    }

    if (body.email !== undefined) {
      const email = String(body.email).trim().toLowerCase();
      if (!email) {
        return NextResponse.json(
          { error: "Email cannot be empty." },
          { status: 400 }
        );
      }
      const emailTaken = await collection.findOne({
        email,
        _id: { $ne: existing._id },
      });
      if (emailTaken) {
        return NextResponse.json(
          { error: "Email is already in use by another user." },
          { status: 409 }
        );
      }
      updateFields.email = email;
    }

    if (body.role !== undefined) {
      const role = String(body.role).trim().toLowerCase();
      if (!role) {
        return NextResponse.json(
          { error: "Role cannot be empty." },
          { status: 400 }
        );
      }
      updateFields.role = role;
    }

    if (body.image_url !== undefined) {
      updateFields.image_url = String(body.image_url).trim();
    }

    const updated = await collection.findOneAndUpdate(
      { _id: existing._id },
      { $set: updateFields },
      { returnDocument: "after" }
    );

    return NextResponse.json({ user: updated }, { status: 200 });
  } catch (err: unknown) {
    console.error("PATCH /api/users/[userId] error:", err);
    return NextResponse.json(
      { error: "Failed to update user." },
      { status: 500 }
    );
  }
}
