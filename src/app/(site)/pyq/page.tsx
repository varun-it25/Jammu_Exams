"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SiteFooter from "@/app/components/footer";
import CollegesSkeleton from "@/app/components/skeletons/colleges-skeleton";
import CollegeCard, { type College } from "@/app/components/college-card";

export default function CollegesPage() {
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadColleges() {
      try {
        const res = await fetch("/api/colleges", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error("Failed to load colleges");
        }

        const data: unknown = await res.json();
        if (!controller.signal.aborted) {
          setColleges(Array.isArray(data) ? (data as College[]) : []);
          setError("");
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : "Something went wrong"
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadColleges();
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <main className="flex min-h-screen flex-col">
        <div className="flex-1">
          <CollegesSkeleton />
        </div>
        <SiteFooter />
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen flex-col">
        <div className="flex-1">
          <div className="mx-auto mt-12 max-w-xl rounded-xl border border-danger-border bg-danger-soft p-6 text-center">
            <p className="font-medium text-danger">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="ja-btn-primary mt-4"
            >
              Try Again
            </button>
          </div>
        </div>
        <SiteFooter />
      </main>
    );
  }

  const query = search.trim().toLowerCase();
  const filteredColleges = colleges.filter((college) => {
    if (!query) return true;
    return (
      college.name?.toLowerCase().includes(query) ||
      college.nic_name?.toLowerCase().includes(query) ||
      college.code?.toLowerCase().includes(query) ||
      college.location?.toLowerCase().includes(query)
    );
  });

  return (
    <main className="flex min-h-screen flex-col">
      <div className="flex-1">
        <div className="mx-auto max-w-6xl px-6 py-10 sm:py-14">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="ja-eyebrow">Question Papers</p>
              <h1 className="mt-2 text-3xl font-bold tracking-[-0.045rem] text-black sm:text-4xl sm:tracking-[-0.0625rem]">
                Colleges
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-black-secondary">
                Select an institution to browse previous year question papers.
              </p>
            </div>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, code, or city..."
              aria-label="Search colleges"
              className="ja-input sm:w-72"
            />
          </div>

          {filteredColleges.length === 0 ? (
            <div className="rounded-xl border border-dashed border-hairline bg-surface/50 px-6 py-16 text-center">
              <p className="text-sm text-black-secondary">
                No colleges found matching{" "}
                <span className="font-medium text-black">&ldquo;{search}&rdquo;</span>
              </p>
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="ja-btn-secondary mt-4"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredColleges.map((college) => (
                <CollegeCard key={college._id} college={college} />
              ))}
            </div>
          )}

          {colleges.length > 0 && (
            <p className="mt-10 text-center text-sm text-black-muted">
              Looking for papers in a different college?{" "}
              <Link
                href="/about"
                className="font-medium text-primary hover:text-primary-active"
              >
                Learn how the archive is organised
              </Link>
              .
            </p>
          )}
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}
