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

    if (name.trim().length < 2) {
      setError("Please enter your name.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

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
    return (
      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-canvas-soft p-4">
        <div
          role="status"
          className="flex items-center gap-2.5 text-sm text-black-muted"
        >
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-hairline border-t-primary"
          />
          Loading your session…
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-canvas-soft p-4 sm:p-6">
      <div className="w-full max-w-md">
        <div className="rounded-xl border border-hairline bg-surface p-6 shadow-soft sm:p-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-black-muted transition-colors hover:text-black"
          >
            <span aria-hidden="true">←</span>
            Jammu Archive
          </Link>

          <p className="ja-eyebrow mt-6">Account</p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-[-0.03rem] text-black">
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-black-secondary">
            Save time when you come back to revise.
          </p>

          <form onSubmit={handleSignUp} className="mt-6 flex flex-col space-y-4">
            <div>
              <label htmlFor="name" className="ja-label">
                Full name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                className="ja-input"
              />
            </div>

            <div>
              <label htmlFor="email" className="ja-label">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="ja-input"
              />
            </div>

            <div>
              <label htmlFor="password" className="ja-label">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className="ja-input"
              />
              <p className="mt-1.5 text-xs text-black-faint">
                Use at least 8 characters.
              </p>
            </div>

            {error && (
              <p role="alert" className="ja-banner-danger">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="ja-btn-primary w-full py-2.5"
            >
              {isSubmitting ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-6 border-t border-hairline pt-5 text-sm text-black-secondary">
            Already have an account?{" "}
            <Link
              href="/auth/signin"
              className="font-medium text-primary hover:text-primary-active"
            >
              Sign in
            </Link>
          </p>
        </div>

        <p className="mt-4 text-center text-xs text-black-faint">
          Just here for papers?{" "}
          <Link href="/pyq" className="text-black-muted underline hover:text-black">
            Browse without signing in
          </Link>
        </p>
      </div>
    </main>
  );
}
