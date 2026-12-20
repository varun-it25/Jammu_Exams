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

function getInitials(user: UserItem): string {
  const source = (user.name || user.email || "U").trim();
  return source.slice(0, 2).toUpperCase() || "U";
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

        setFetchError(null);
        setUsers(parseUsersResponse(data));
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setFetchError(
          err instanceof Error ? err.message : "Could not load users."
        );
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [usersApiUrl]
  );

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      void fetchUsers(controller.signal);
    });
    return () => controller.abort();
  }, [fetchUsers]);

  const refreshUsers = useCallback(() => {
    setLoading(true);
    setFetchError(null);
    void fetchUsers();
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

  const stats = useMemo(() => {
    const admins = users.filter(
      (u) => (u.role || "user").toLowerCase() === "admin"
    ).length;
    const verified = users.filter((u) => Boolean(u.emailVerified)).length;
    return [
      { label: "Total users", value: users.length },
      { label: "Administrators", value: admins },
      { label: "Verified emails", value: verified },
    ];
  }, [users]);

  const initialLoad = loading && users.length === 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="ja-eyebrow">Administration</p>
          <h1 className="ja-page-title mt-1.5">Users</h1>
          <p className="mt-2 text-sm leading-6 text-black-secondary">
            View registered users, roles, verification status, and account dates.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshUsers}
          disabled={loading}
          className="ja-btn-secondary self-start sm:self-auto"
        >
          <svg
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6"
            />
          </svg>
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      {/* Summary */}
      <section aria-label="User summary" className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="ja-card p-5">
            <p className="ja-eyebrow">{stat.label}</p>
            <p className="mt-2 text-2xl font-bold tracking-[-0.03rem] text-black tabular-nums">
              {initialLoad ? (
                <span className="ja-skeleton inline-block h-7 w-12 align-middle" />
              ) : (
                stat.value.toLocaleString()
              )}
            </p>
          </div>
        ))}
      </section>

      {/* Error Banner */}
      {fetchError && (
        <div role="alert" className="ja-banner-danger">
          <span>{fetchError}</span>
          <button
            type="button"
            onClick={refreshUsers}
            disabled={loading}
            className="shrink-0 cursor-pointer text-xs font-medium text-danger underline-offset-2 hover:underline disabled:opacity-50"
          >
            Retry
          </button>
        </div>
      )}

      {/* Search & Filter */}
      <div className="ja-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-full flex-col gap-3 sm:max-w-xl sm:flex-row">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            aria-label="Search users"
            className="ja-input sm:max-w-sm"
          />

          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            aria-label="Filter by role"
            className="ja-input sm:w-44"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r === "ALL" ? "All Roles" : r}
              </option>
            ))}
          </select>
        </div>

        <div className="shrink-0 text-sm text-black-muted">
          Showing{" "}
          <span className="font-semibold text-black-secondary">
            {initialLoad ? "—" : filteredUsers.length}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-black-secondary">
            {initialLoad ? "—" : users.length}
          </span>{" "}
          users
        </div>
      </div>

      {/* Table */}
      <section className="ja-card overflow-hidden" aria-label="Registered users">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-hairline bg-canvas-soft/80 text-xs font-semibold uppercase tracking-[0.125px] text-black-faint">
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Email</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline text-sm">
              {initialLoad ? (
                [1, 2, 3, 4, 5].map((n) => (
                  <tr key={n} aria-hidden="true">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="ja-skeleton h-9 w-9 shrink-0 rounded-full" />
                        <div className="space-y-2">
                          <div className="ja-skeleton h-3.5 w-32" />
                          <div className="ja-skeleton h-3 w-24" />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="ja-skeleton h-3.5 w-40" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="ja-skeleton h-5 w-16 rounded-full" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="ja-skeleton h-5 w-20 rounded-full" />
                    </td>
                    <td className="px-5 py-4">
                      <div className="ja-skeleton h-3.5 w-24" />
                    </td>
                  </tr>
                ))
              ) : users.length === 0 && fetchError ? (
                <tr>
                  <td colSpan={5} className="px-5 py-14 text-center">
                    <p className="text-sm font-semibold text-black">
                      Couldn&apos;t load users
                    </p>
                    <p className="mt-1 text-sm text-black-muted">
                      Check your connection or permissions and try again.
                    </p>
                    <button
                      type="button"
                      onClick={refreshUsers}
                      disabled={loading}
                      className="ja-btn-secondary mt-4"
                    >
                      Try again
                    </button>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-14 text-center">
                    <p className="text-sm font-semibold text-black">
                      {users.length === 0 ? "No users yet" : "No matching users"}
                    </p>
                    <p className="mt-1 text-sm text-black-muted">
                      {users.length === 0
                        ? "Registered accounts will appear here once people sign up."
                        : "Try adjusting your search or role filter."}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user, idx) => {
                  const role = (user.role || "user").toLowerCase();
                  const isAdmin = role === "admin";
                  const avatarSrc = user.image_url || user.image || "";
                  const isVerified = Boolean(user.emailVerified);

                  return (
                    <tr
                      key={getUserKey(user, idx)}
                      className="transition-colors hover:bg-canvas-soft/70"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-hairline bg-canvas-soft text-[11px] font-semibold text-black-secondary">
                            <span aria-hidden="true">{getInitials(user)}</span>
                            {avatarSrc && (
                              <img
                                src={avatarSrc}
                                alt=""
                                className="absolute inset-0 h-full w-full object-cover"
                                onError={(e) => {
                                  (
                                    e.currentTarget as HTMLImageElement
                                  ).style.display = "none";
                                }}
                              />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-black">
                              {user.name || "—"}
                            </p>
                            {user._id && (
                              <p className="truncate font-mono text-[11px] text-black-faint">
                                {String(user._id)}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-black-secondary">
                        {user.email || "—"}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
                            isAdmin
                              ? "border-primary/20 bg-primary/10 text-primary"
                              : "border-hairline bg-canvas-soft text-black-secondary"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${
                              isAdmin ? "bg-primary" : "bg-black-faint"
                            }`}
                          />
                          {role}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="ja-badge">
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${
                              isVerified ? "bg-sticker-green" : "bg-black-faint"
                            }`}
                          />
                          {isVerified ? "Verified" : "Unverified"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-black-muted">
                        {formatDate(user.createdAt)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
