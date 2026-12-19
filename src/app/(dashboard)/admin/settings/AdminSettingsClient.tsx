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

interface PlatformConfigState {
  defaultUniCode: string;
  defaultCollegeCode: string;
  defaultAcademicYear: string;
  maintenanceMode: boolean;
}

const EMPTY_PROFILE_FORM: ProfileFormState = {
  name: "",
  email: "",
  role: "admin",
  image_url: "",
};

const DEFAULT_PLATFORM_CONFIG: PlatformConfigState = {
  defaultUniCode: "UNI001",
  defaultCollegeCode: "COL001",
  defaultAcademicYear: "2026",
  maintenanceMode: false,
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
  const [platformConfig, setPlatformConfig] = useState<PlatformConfigState>(
    DEFAULT_PLATFORM_CONFIG
  );

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const uploaderRef = useRef<ImageUploaderHandle>(null);

  const loadSettings = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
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
        setLoading(false);
      }
    },
    [cleanBaseUrl, userId, userEmail]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadSettings(controller.signal);
    return () => controller.abort();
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

  async function handlePlatformSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSavingConfig(true);
    try {
      const res = await fetch(`${cleanBaseUrl}/api/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          default_uni_code: platformConfig.defaultUniCode.trim().toUpperCase(),
          default_col_code: platformConfig.defaultCollegeCode
            .trim()
            .toUpperCase(),
          default_acd_year: Number(platformConfig.defaultAcademicYear) || 2026,
          maintenance_mode: platformConfig.maintenanceMode,
        }),
      });

      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const message =
          data && typeof data === "object" && "error" in data
            ? String((data as { error?: string }).error)
            : data && typeof data === "object" && "message" in data
            ? String((data as { message?: string }).message)
            : "Failed to save dashboard defaults.";
        throw new Error(message);
      }

      setSuccess("Dashboard defaults saved.");
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save dashboard defaults."
      );
    } finally {
      setSavingConfig(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage admin account details, avatar image, and default academic codes.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadSettings()}
            disabled={loading}
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {/* Feedback Banners */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span>{success}</span>
            <button
              type="button"
              onClick={() => setSuccess(null)}
              className="text-xs font-medium underline ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Admin Account Card */}
        <form
          onSubmit={handleProfileSubmit}
          className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-3.5">
              {profileForm.image_url ? (
                <img
                  src={profileForm.image_url}
                  alt={profileForm.name || "Admin avatar"}
                  className="h-12 w-12 rounded-full object-cover border border-slate-200 shrink-0"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
                />
              ) : (
                <div className="h-12 w-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-sm font-semibold uppercase text-slate-700 shrink-0">
                  {(profileForm.name || profileForm.email || "AD")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Admin Account
                </h2>
                <p className="text-xs text-slate-500">
                  {profile?._id
                    ? `ID: ${String(profile._id)}`
                    : "User profile settings"}
                  {profile?.emailVerified !== undefined
                    ? ` · ${profile.emailVerified ? "Email Verified" : "Email Unverified"}`
                    : ""}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
              {profileForm.role || "admin"}
            </span>
          </div>

          {loading ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Loading account details...
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, name: e.target.value })
                    }
                    placeholder="varun"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={profileForm.email}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, email: e.target.value })
                    }
                    placeholder="varun@email.com"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Role
                  </label>
                  <select
                    value={profileForm.role}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, role: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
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

          <div className="flex justify-end pt-3 border-t border-slate-200">
            <button
              type="submit"
              disabled={savingProfile || loading}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
            >
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}