"use client";

import { authClient } from "@/lib/auth-client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

export default function SignUpPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [name, setName] = useState("");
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

  const handleSignUp = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const { error: signUpError } = await authClient.signUp.email({
        email: email.trim(),
        password,
        name: name.trim(),
      });

      if (signUpError) {
        setError(signUpError.message ?? "Sign up failed. Please try again.");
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
        onSubmit={handleSignUp}
        className="w-full max-w-sm flex flex-col space-y-4"
      >
        <h1 className="text-xl font-semibold">Create Account</h1>

        <input
          type="text"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="border rounded-md px-3 py-2 text-sm"
        />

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
          {isSubmitting ? "Signing Up..." : "Sign Up"}
        </button>

        <p className="text-sm text-zinc-500">
          Already have an account?{" "}
          <Link href="/auth/signin" className="underline font-medium">
            Sign In
          </Link>
        </p>
      </form>
    </div>
  );
}