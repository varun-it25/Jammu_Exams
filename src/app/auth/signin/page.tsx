"use client";

import { authClient } from "@/lib/auth-client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

export default function SignInPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isPending && session) {
      const target = session.user.role === "admin" ? "/admin" : "/user";
      router.replace(target);
    }
  }, [session, isPending, router]);

  const handleSignIn = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const { error: signInError } = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message ?? "Sign in failed. Please try again.");
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isPending || session) {
    return <p className="p-6">Loading...</p>;
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4">
      <form
        onSubmit={handleSignIn}
        className="w-full max-w-sm flex flex-col space-y-4"
      >
        <h1 className="text-xl font-semibold">Sign In</h1>

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="border rounded-md px-3 py-2 text-sm"
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="border rounded-md px-3 py-2 text-sm"
        />

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 rounded-md py-2 text-sm font-medium disabled:opacity-50"
        >
          {isSubmitting ? "Signing In..." : "Sign In"}
        </button>

        <p className="text-sm text-zinc-500">
          Don&apos;t have an account?{" "}
          <Link href="/auth/signup" className="underline font-medium">
            Sign Up
          </Link>
        </p>
      </form>
    </div>
  );
}