"use client";

import { useState } from "react";
import CollegesSkeleton from "@/app/components/skeletons/colleges-skeleton";
import { useGetColleges } from "@/app/hooks/college.hook";
import CollegeCard from "@/app/components/college-card";

export default function CollegesPage() {
    const { loading, data, error } = useGetColleges();
    const [search, setSearch] = useState("");
    const colleges = data ?? [];

    if (loading) return <CollegesSkeleton />;

    if (error) {
        return (
            <div className="max-w-xl mx-auto mt-12 p-6 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-center">
                <p className="text-red-600 dark:text-red-400 font-medium">{error}</p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-4 px-4 py-2 text-sm font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 transition"
                >
                  Try Again
                </button>
            </div>
        );
    }

    const filteredColleges = colleges.filter((college) => {
        const query = search.toLowerCase();
        return (
            college.name?.toLowerCase().includes(query) ||
            college.nic_name?.toLowerCase().includes(query) ||
            college.code?.toLowerCase().includes(query) ||
            college.location?.toLowerCase().includes(query)
        );
    });

    return (
        <div className="w-full h-full overflow-auto">
            <div className="max-w-6xl mx-auto p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
                          Colleges
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          Select an institution to browse previous year question papers
                        </p>
                    </div>

                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search by name, code, or city..."
                      className="w-full sm:w-72 px-4 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                {
                  filteredColleges.length === 0
                    ? (
                      <div className="text-center py-16 border border-dashed border-gray-300 dark:border-gray-800 rounded-xl">
                        <p className="text-gray-500 dark:text-gray-400">
                          No colleges found matching &ldquo;{search}&rdquo;
                        </p>
                      </div>
                    )
                    : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {
                          filteredColleges.map((college) => (
                            <CollegeCard key={college._id} college={college} />
                          ))
                        }
                      </div>
                    )
                }
            </div>
        </div>
    );
}