"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ImageUploader,
  type ImageUploaderHandle,
} from "@/app/components/image-uploader";

export interface AdminUserProfile {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  role?: string;
  image_url?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

interface AdminSettingsClientProps {
  apiBaseUrl: string;
  cloudName: string;
  uploadPreset: string;
  userId?: string;
  userEmail?: string;
}

interface ProfileFormState {
  name: string;
  email: string;
  role: string;
  image_url: string;
}

const EMPTY_PROFILE_FORM: ProfileFormState = {
  name: "",
  email: "",
  role: "admin",
  image_url: "",
};

function parseUserFromResponse(data: unknown): AdminUserProfile | null {
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  if (record.user && typeof record.user === "object") {
    return record.user as AdminUserProfile;
  }
  if (Array.isArray(record.users) && record.users.length > 0) {
    return record.users[0] as AdminUserProfile;
  }
  if ("email" in record || "name" in record) {
    return record as unknown as AdminUserProfile;
  }
  return null;
}

function getInitials(name: string, email: string): string {
  return (name || email || "AD").trim().slice(0, 2).toUpperCase() || "AD";
}

export default function AdminSettingsClient({
  apiBaseUrl,
  cloudName,
  uploadPreset,
  userId = "",
  userEmail = "",
}: AdminSettingsClientProps) {
  const cleanBaseUrl = apiBaseUrl.replace(/\/+$/, "");

  const [profile, setProfile] = useState<AdminUserProfile | null>(null);
  const [profileForm, setProfileForm] =
    useState<ProfileFormState>(EMPTY_PROFILE_FORM);

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const uploaderRef = useRef<ImageUploaderHandle>(null);

  const loadSettings = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const query = new URLSearchParams();
        if (userId) query.set("id", userId);
        else if (userEmail) query.set("email", userEmail);

        const endpoint = query.toString()
          ? `${cleanBaseUrl}/api/users?${query.toString()}`
          : `${cleanBaseUrl}/api/users`;

        const res = await fetch(endpoint, {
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
              : `Failed to load user settings (${res.status})`;
          throw new Error(message);
        }

        setError(null);
        const loadedUser = parseUserFromResponse(data);
        if (loadedUser) {
          setProfile(loadedUser);
          setProfileForm({
            name: loadedUser.name || "",
            email: loadedUser.email || "",
            role: loadedUser.role || "admin",
            image_url: loadedUser.image_url || "",
          });
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(
          err instanceof Error ? err.message : "Could not load settings."
        );
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [cleanBaseUrl, userId, userEmail]
  );

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      void loadSettings(controller.signal);
    });
    return () => controller.abort();
  }, [loadSettings]);

  const refreshSettings = useCallback(() => {
    setLoading(true);
    setError(null);
    void loadSettings();
  }, [loadSettings]);

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedName = profileForm.name.trim();
    const trimmedEmail = profileForm.email.trim();
    const trimmedRole = profileForm.role.trim() || "admin";

    if (!trimmedName || !trimmedEmail) {
      setError("Name and email are required.");
      return;
    }

    const targetId = String(profile?._id || profile?.id || userId || "").trim();
    if (!targetId) {
      setError("User ID is missing; cannot update profile.");
      return;
    }

    setSavingProfile(true);
    try {
      const uploadedOrExistingUrl =
        (await uploaderRef.current?.uploadPendingFile()) ??
        profileForm.image_url.trim();

      const payload = {
        name: trimmedName,
        email: trimmedEmail,
        role: trimmedRole,
        image_url: uploadedOrExistingUrl,
      };

      const res = await fetch(
        `${cleanBaseUrl}/api/users/${encodeURIComponent(targetId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const message =
          data && typeof data === "object" && "error" in data
            ? String((data as { error?: string }).error)
            : data && typeof data === "object" && "message" in data
            ? String((data as { message?: string }).message)
            : "Failed to update profile settings.";
        throw new Error(message);
      }

      const updated = parseUserFromResponse(data) ?? {
        ...(profile ?? {}),
        ...payload,
      };
      setProfile(updated);
      setProfileForm((prev) => ({
        ...prev,
        name: updated.name ?? payload.name,
        email: updated.email ?? payload.email,
        role: updated.role ?? payload.role,
        image_url: updated.image_url ?? payload.image_url,
      }));
      uploaderRef.current?.reset();
      setSuccess("Profile settings updated.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Could not save profile settings."
      );
    } finally {
      setSavingProfile(false);
    }
  }

  const avatarInitials = getInitials(profileForm.name, profileForm.email);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="ja-eyebrow">Administration</p>
          <h1 className="ja-page-title mt-1.5">Settings</h1>
          <p className="mt-2 text-sm leading-6 text-black-secondary">
            Manage admin account details and avatar image.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshSettings}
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

      {/* Feedback Banners */}
      {error && (
        <div role="alert" className="ja-banner-danger">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="shrink-0 cursor-pointer text-xs font-medium text-danger underline-offset-2 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {success && (
        <div className="ja-banner-success">
          <span>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess(null)}
            className="shrink-0 cursor-pointer text-xs font-medium text-black-muted underline underline-offset-2 hover:text-black"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Admin Account Card */}
      <form onSubmit={handleProfileSubmit} className="ja-card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-hairline p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-hairline bg-canvas-soft text-sm font-semibold text-black-secondary">
              <span aria-hidden="true">{avatarInitials}</span>
              {profileForm.image_url && (
                <img
                  src={profileForm.image_url}
                  alt={profileForm.name || "Admin avatar"}
                  className="absolute inset-0 h-full w-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display =
                      "none";
                  }}
                />
              )}
            </span>

            <div className="min-w-0">
              <h2 className="text-base font-semibold tracking-[-0.015rem] text-black">
                Admin Account
              </h2>
              <p className="truncate text-xs text-black-muted">
                {profileForm.email || profile?._id
                  ? [
                      profileForm.email,
                      profile?._id ? `ID: ${String(profile._id)}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : "User profile settings"}
              </p>
            </div>
          </div>

          <span className="ja-badge w-fit shrink-0 capitalize">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-primary"
            />
            {profileForm.role || "admin"}
          </span>
        </div>

        <div className="p-6">
          {loading && !profile ? (
            <div className="space-y-5" aria-busy="true" aria-label="Loading account settings">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="space-y-2">
                    <div className="ja-skeleton h-3 w-16" />
                    <div className="ja-skeleton h-9 w-full" />
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <div className="ja-skeleton h-3 w-24" />
                <div className="ja-skeleton h-20 w-full" />
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="settings-name" className="ja-label">
                    Name *
                  </label>
                  <input
                    id="settings-name"
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, name: e.target.value })
                    }
                    placeholder="varun"
                    className="ja-input"
                  />
                </div>

                <div>
                  <label htmlFor="settings-email" className="ja-label">
                    Email *
                  </label>
                  <input
                    id="settings-email"
                    type="email"
                    required
                    value={profileForm.email}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, email: e.target.value })
                    }
                    placeholder="varun@email.com"
                    className="ja-input"
                  />
                </div>

                <div>
                  <label htmlFor="settings-role" className="ja-label">
                    Role
                  </label>
                  <select
                    id="settings-role"
                    value={profileForm.role}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, role: e.target.value })
                    }
                    className="ja-input"
                  >
                    <option value="admin">admin</option>
                    <option value="user">user</option>
                  </select>
                </div>
              </div>

              <ImageUploader
                ref={uploaderRef}
                label="Profile Avatar"
                value={profileForm.image_url}
                onChange={(url) =>
                  setProfileForm((prev) => ({ ...prev, image_url: url }))
                }
                uploadOnSelect={false}
                cloudName={cloudName}
                uploadPreset={uploadPreset}
              />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-hairline bg-canvas-soft/40 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-black-faint">
            {profile?.emailVerified !== undefined
              ? profile.emailVerified
                ? "Email verified"
                : "Email unverified"
              : "Changes apply to your admin account."}
          </p>
          <button
            type="submit"
            disabled={savingProfile || loading}
            className="ja-btn-primary self-start sm:self-auto"
          >
            {savingProfile ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
