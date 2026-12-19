import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

type AdminSession = NonNullable<
  Awaited<ReturnType<typeof auth.api.getSession>>
>;

type AdminGuardResult =
  | { session: AdminSession; response?: never }
  | { session?: never; response: NextResponse };

/**
 * Verifies that the current request belongs to an authenticated admin user.
 * Returns either the session or a ready-to-return error response.
 */
export async function requireAdmin(): Promise<AdminGuardResult> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return {
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  if (session.user.role !== "admin") {
    return {
      response: NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      ),
    };
  }

  return { session };
}
