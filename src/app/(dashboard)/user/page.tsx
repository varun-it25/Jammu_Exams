import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export const instant = false;

export default async function UserPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/auth/signin");
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">Welcome, {session.user.name}</h1>
      <p className="text-sm text-zinc-500 mt-1">
        Role: {session.user.role ?? "user"}
      </p>
    </div>
  );
}