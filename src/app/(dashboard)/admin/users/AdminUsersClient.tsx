"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";

export interface UserItem {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  role?: string;
  image_url?: string;
  image?: string | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

interface AdminUsersClientProps {
  apiBaseUrl: string;
}

const ROLES = ["ALL", "admin", "user"] as const;

function parseUsersResponse(data: unknown): UserItem[] {
  if (Array.isArray(data)) return data as UserItem[];
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (Array.isArray(record.users)) return record.users as UserItem[];
    if (Array.isArray(record.data)) return record.data as UserItem[];
  }
  return [];
}

function getUserKey(user: UserItem, index: number): string {
  return String(user._id || user.id || user.email || index);
}

function formatDate(value?: string | Date): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdminUsersClient({ apiBaseUrl }: AdminUsersClientProps) {
  const cleanBaseUrl = apiBaseUrl.replace(/\/+$/, "");
  const usersApiUrl = `${cleanBaseUrl}/api/users`;

  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [selectedRole, setSelectedRole] = useState<string>("ALL");

  const fetchUsers = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setFetchError(null);
      try {
        const res = await fetch(usersApiUrl, {
          cache: "no-store",
          signal,
        });
        const data: unknown = await res.json().catch(() => null);

        if (!res.ok) {
          const message =
            data && typeof data === "object" && "error" in data
              ? String((data as { error?: string }).error)
              : data && typeof data === "object" && "message" in data
              ? String((data as { message?: string }).message)
              : `Failed to fetch users (${res.status})`;
          throw new Error(message);
        }

        setUsers(parseUsersResponse(data));
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setFetchError(
          err instanceof Error ? err.message : "Could not load users."
        );
      } finally {
        setLoading(false);
      }
    },
    [usersApiUrl]
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchUsers(controller.signal);
    return () => controller.abort();
  }, [fetchUsers]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const userRole = (u.role || "user").toLowerCase();
      const matchesRole =
        selectedRole === "ALL" || userRole === selectedRole.toLowerCase();
      const matchesQuery =
        !q ||
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        userRole.includes(q);

      return matchesRole && matchesQuery;
    });
  }, [users, search, selectedRole]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Users</h1>
            <p className="text-sm text-slate-500 mt-1">
              View registered users, roles, verification status, and account dates.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void fetchUsers()}
            disabled={loading}
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {/* Error Banner */}
        {fetchError && (
          <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{fetchError}</span>
            <button
              type="button"
              onClick={() => void fetchUsers()}
              className="font-medium underline ml-4 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:max-w-2xl">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full sm:max-w-sm rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />

            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r === "ALL" ? "All Roles" : r}
                </option>
              ))}
            </select>
          </div>

          <div className="text-sm text-slate-500 shrink-0">
            Showing{" "}
            <span className="font-semibold text-slate-800">
              {filteredUsers.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-slate-800">
              {users.length}
            </span>{" "}
            users
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">User</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Verified</th>
                  <th className="py-3.5 px-4">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-12 px-4 text-center text-slate-500"
                    >
                      Loading users from {usersApiUrl}...
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-12 px-4 text-center text-slate-500"
                    >
                      No users found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user, idx) => {
                    const role = user.role || "user";
                    const avatarSrc = user.image_url || user.image || "";

                    return (
                      <tr
                        key={getUserKey(user, idx)}
                        className="hover:bg-slate-50/70 transition"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            {avatarSrc ? (
                              <img
                                src={avatarSrc}
                                alt={user.name}
                                className="h-9 w-9 rounded-full object-cover border border-slate-200 shrink-0"
                                onError={(e) => {
                                  (
                                    e.currentTarget as HTMLImageElement
                                  ).style.display = "none";
                                }}
                              />
                            ) : (
                              <div className="h-9 w-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-semibold uppercase text-slate-700 shrink-0">
                                {(user.name || user.email || "U")
                                  .slice(0, 2)
                                  .toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="font-semibold text-slate-900">
                                {user.name || "—"}
                              </div>
                              {user._id && (
                                <div className="text-xs text-slate-400 font-mono">
                                  {String(user._id)}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {user.email}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              role === "admin"
                                ? "bg-indigo-50 text-indigo-700"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {role}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {user.emailVerified ? "Verified" : "Unverified"}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                          {formatDate(user.createdAt)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}