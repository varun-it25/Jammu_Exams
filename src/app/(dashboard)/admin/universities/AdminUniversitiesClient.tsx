"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ImageUploader,
  type ImageUploaderHandle,
} from "@/app/components/image-uploader";

export interface UniversityLocation {
  state: string;
  district: string;
  area: string;
  long: string;
  lat: string;
}

export interface University {
  _id: string;
  code: string;
  name: string;
  nic_name: string;
  img_url: string;
  established_at?: number;
  location_obj?: UniversityLocation;
  location: string;
}

interface AdminUniversitiesClientProps {
  apiBaseUrl: string;
  cloudName: string;
  uploadPreset: string;
}

interface FormState {
  code: string;
  name: string;
  nic_name: string;
  img_url: string;
  established_at: string;
  area: string;
  district: string;
  state: string;
  lat: string;
  long: string;
}

const EMPTY_FORM: FormState = {
  code: "",
  name: "",
  nic_name: "",
  img_url: "",
  established_at: "",
  area: "",
  district: "",
  state: "Jammu and Kashmir",
  lat: "",
  long: "",
};

function parseUniversitiesResponse(data: unknown): University[] {
  if (Array.isArray(data)) return data as University[];
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (Array.isArray(record.universities)) {
      return record.universities as University[];
    }
    if (Array.isArray(record.data)) {
      return record.data as University[];
    }
  }
  return [];
}

function splitLocationFallback(locationStr: string) {
  const parts = locationStr
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    area: parts[0] ?? "",
    district: parts[1] ?? "",
    state: parts[2] ?? "Jammu and Kashmir",
  };
}

export default function AdminUniversitiesClient({
  apiBaseUrl,
  cloudName,
  uploadPreset,
}: AdminUniversitiesClientProps) {
  const cleanBaseUrl = apiBaseUrl.replace(/\/+$/, "");
  const universitiesApiUrl = `${cleanBaseUrl}/api/universities`;
  const createUniversityApiUrl = `${universitiesApiUrl}/create`;

  const [universities, setUniversities] = useState<University[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<University | null>(null);

  const uploaderRef = useRef<ImageUploaderHandle>(null);

  const fetchUniversities = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const res = await fetch(universitiesApiUrl, {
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
              : `Failed to fetch universities (${res.status})`;
          throw new Error(message);
        }
        setUniversities(parseUniversitiesResponse(data));
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setFetchError(
          err instanceof Error ? err.message : "Could not load universities."
        );
      } finally {
        setLoading(false);
      }
    },
    [universitiesApiUrl]
  );

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      void fetchUniversities(controller.signal);
    });
    return () => controller.abort();
  }, [fetchUniversities]);

  const refreshUniversities = useCallback(() => {
    setLoading(true);
    setFetchError(null);
    void fetchUniversities();
  }, [fetchUniversities]);

  const filteredUniversities = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return universities;
    return universities.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.code.toLowerCase().includes(q) ||
        u.nic_name.toLowerCase().includes(q) ||
        u.location.toLowerCase().includes(q) ||
        String(u.established_at ?? "").includes(q)
    );
  }, [universities, search]);

  function openCreateModal() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setIsModalOpen(true);
    uploaderRef.current?.reset();
  }

  function openEditModal(uni: University) {
    const fallback = splitLocationFallback(uni.location);
    setEditingId(uni._id);
    setForm({
      code: uni.code,
      name: uni.name,
      nic_name: uni.nic_name,
      img_url: uni.img_url,
      established_at:
        uni.established_at !== undefined ? String(uni.established_at) : "",
      area: uni.location_obj?.area || fallback.area,
      district: uni.location_obj?.district || fallback.district,
      state: uni.location_obj?.state || fallback.state,
      lat: uni.location_obj?.lat || "",
      long: uni.location_obj?.long || "",
    });
    setError(null);
    setIsModalOpen(true);
    uploaderRef.current?.reset();
  }

  function closeModal() {
    if (submitting) return;
    uploaderRef.current?.reset();
    setIsModalOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const code = form.code.trim().toUpperCase();
    const name = form.name.trim();
    const nic_name = form.nic_name.trim().toUpperCase();
    const area = form.area.trim();
    const district = form.district.trim();
    const state = form.state.trim();
    const lat = form.lat.trim();
    const long = form.long.trim();
    const estTrimmed = form.established_at.trim();

    if (!name || !nic_name || !area || !district) {
      setError("Name, Short Name, Area, and District are required.");
      return;
    }

    let establishedNum: number | undefined;
    if (estTrimmed) {
      establishedNum = Number(estTrimmed);
      if (Number.isNaN(establishedNum)) {
        setError("Established Year must be a valid number.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const uploadedOrExistingUrl =
        (await uploaderRef.current?.uploadPendingFile()) ?? form.img_url.trim();

      const locationObj: UniversityLocation = {
        state,
        district,
        area,
        long,
        lat,
      };

      const formattedLoc = [area, district].filter(Boolean).join(", ");

      if (editingId) {
        const updatePayload = {
          ...(code ? { code } : {}),
          name,
          nic_name,
          img_url: uploadedOrExistingUrl,
          ...(establishedNum !== undefined ? { established_at: establishedNum } : {}),
          location: locationObj,
        };

        const res = await fetch(`${universitiesApiUrl}/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatePayload),
        });
        const data: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(
            data && typeof data === "object" && "error" in data
              ? String((data as { error?: string }).error)
              : "Failed to update university."
          );
        }
        const updatedUni: University =
          data && typeof data === "object" && "university" in data
            ? ((data as { university: University }).university ?? {
                _id: editingId,
                code,
                name,
                nic_name,
                img_url: uploadedOrExistingUrl,
                established_at: establishedNum,
                location_obj: locationObj,
                location: formattedLoc,
              })
            : {
                _id: editingId,
                code,
                name,
                nic_name,
                img_url: uploadedOrExistingUrl,
                established_at: establishedNum,
                location_obj: locationObj,
                location: formattedLoc,
              };

        setUniversities((prev) =>
          prev.map((u) => (u._id === editingId ? updatedUni : u))
        );
      } else {
        const createPayload = {
          name,
          nic_name,
          img_url: uploadedOrExistingUrl,
          ...(establishedNum !== undefined ? { established_at: establishedNum } : {}),
          location: locationObj,
        };

        const res = await fetch(createUniversityApiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(createPayload),
        });
        const data: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(
            data && typeof data === "object" && "error" in data
              ? String((data as { error?: string }).error)
              : "Failed to create university."
          );
        }
        const createdUni: University =
          data && typeof data === "object" && "university" in data
            ? ((data as { university: University }).university ?? {
                _id: crypto.randomUUID().replace(/-/g, "").slice(0, 24),
                code: "",
                name,
                nic_name,
                img_url: uploadedOrExistingUrl,
                established_at: establishedNum,
                location_obj: locationObj,
                location: formattedLoc,
              })
            : {
                _id: crypto.randomUUID().replace(/-/g, "").slice(0, 24),
                code: "",
                name,
                nic_name,
                img_url: uploadedOrExistingUrl,
                established_at: establishedNum,
                location_obj: locationObj,
                location: formattedLoc,
              };

        setUniversities((prev) => [createdUni, ...prev]);
      }

      uploaderRef.current?.reset();
      setIsModalOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to save university."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const targetId = deleteTarget._id;
    try {
      const res = await fetch(`${universitiesApiUrl}/${targetId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data: unknown = await res.json().catch(() => null);
        throw new Error(
          data && typeof data === "object" && "error" in data
            ? String((data as { error?: string }).error)
            : "Failed to delete university."
        );
      }
      setUniversities((prev) => prev.filter((u) => u._id !== targetId));
      setDeleteTarget(null);
    } catch (err: unknown) {
      setFetchError(
        err instanceof Error ? err.message : "Could not delete university."
      );
      setDeleteTarget(null);
    }
  }

  return (
    <div className="w-full">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="ja-eyebrow">Administration</p>
            <h1 className="mt-1 text-2xl font-bold tracking-[-0.03rem] text-black sm:text-3xl">Universities</h1>
            <p className="mt-1 text-sm text-black-muted">
              Manage registered universities, codes, logos, and campus locations.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={refreshUniversities}
              disabled={loading}
              className="ja-btn-secondary"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="ja-btn-primary"
            >
              + Add University
            </button>
          </div>
        </div>

        {/* Fetch Error Banner */}
        {fetchError && (
          <div className="ja-banner-danger">
            <span>{fetchError}</span>
            <button
              type="button"
              onClick={refreshUniversities}
              className="shrink-0 cursor-pointer text-xs font-medium text-danger underline-offset-2 hover:underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Search & Stats */}
        <div className="ja-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, code, short name, location, or year..."
            className="ja-input sm:max-w-md"
          />
          <div className="text-sm text-black-muted">
            Showing{" "}
            <span className="font-semibold text-black-secondary">
              {filteredUniversities.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-black-secondary">
              {universities.length}
            </span>{" "}
            universities
          </div>
        </div>

        {/* Table */}
        <div className="ja-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-canvas-soft/80 text-xs font-semibold uppercase tracking-[0.125px] text-black-faint">
                  <th className="py-3.5 px-4">University</th>
                  <th className="py-3.5 px-4">Code</th>
                  <th className="py-3.5 px-4">Short Name</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Est.</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-14 text-center">
                      <div className="mx-auto flex max-w-xs flex-col items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="h-6 w-6 animate-spin rounded-full border-2 border-hairline border-t-primary"
                        />
                        <p className="text-sm text-black-muted">
                          Loading universities…
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : filteredUniversities.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-14 text-center">
                      <p className="text-sm font-semibold text-black">
                        No universities found
                      </p>
                      <p className="mt-1 text-sm text-black-muted">
                        {search.trim()
                          ? `Nothing matches “${search.trim()}”. Try a different search.`
                          : "Add your first university to start building the archive."}
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredUniversities.map((uni) => (
                    <tr
                      key={uni._id}
                      className="hover:bg-canvas-soft/70 transition"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={uni.img_url || "/placeholder-uni.png"}
                            alt={uni.name}
                            className="h-11 w-11 rounded-lg object-contain bg-surface border border-hairline p-1 shrink-0"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display =
 "none";
                            }}
                          />
                          <div>
                            <div className="font-semibold text-black">
                              {uni.name}
                            </div>
                            <div className="text-xs text-black-faint font-mono">
                              {uni._id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="ja-badge-mono">
                          {uni.code}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="ja-badge">
                          {uni.nic_name}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-black-muted">
                        {uni.location}
                      </td>
                      <td className="py-3.5 px-4 text-black-muted">
                        {uni.established_at ?? "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(uni)}
                          className="ja-btn-utility mr-2"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(uni)}
                          className="ja-btn-danger"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
          <div className="ja-modal max-w-lg">
            <div className="flex items-center justify-between pb-4 border-b border-hairline">
              <h2 className="text-lg font-semibold">
                {editingId ? "Edit University" : "Add University"}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                aria-label="Close modal"
                className="ja-icon-btn text-lg leading-none"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {error && (
                <div role="alert" className="ja-banner-danger mb-4">
                  {error}
                </div>
              )}

              <div>
                <label className="ja-label">
                  University Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Cluster University of Jammu"
                  className="ja-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="ja-label">
                    Short Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nic_name}
                    onChange={(e) =>
                      setForm({ ...form, nic_name: e.target.value })
                    }
                    placeholder="CLUJ"
                    className="ja-input uppercase"
                  />
                </div>

                <div>
                  <label className="ja-label">
                    Established Year
                  </label>
                  <input
                    type="number"
                    value={form.established_at}
                    onChange={(e) =>
                      setForm({ ...form, established_at: e.target.value })
                    }
                    placeholder="2016"
                    className="ja-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="ja-label">
                    Area *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.area}
                    onChange={(e) => setForm({ ...form, area: e.target.value })}
                    placeholder="Canal Road, Jewel"
                    className="ja-input"
                  />
                </div>

                <div>
                  <label className="ja-label">
                    District *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.district}
                    onChange={(e) =>
                      setForm({ ...form, district: e.target.value })
                    }
                    placeholder="Jammu"
                    className="ja-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="ja-label">
                    State
                  </label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) =>
                      setForm({ ...form, state: e.target.value })
                    }
                    placeholder="Jammu and Kashmir"
                    className="ja-input"
                  />
                </div>

                <div>
                  <label className="ja-label">
                    Latitude
                  </label>
                  <input
                    type="text"
                    value={form.lat}
                    onChange={(e) => setForm({ ...form, lat: e.target.value })}
                    placeholder="32.7249"
                    className="ja-input"
                  />
                </div>

                <div>
                  <label className="ja-label">
                    Longitude
                  </label>
                  <input
                    type="text"
                    value={form.long}
                    onChange={(e) => setForm({ ...form, long: e.target.value })}
                    placeholder="74.8521"
                    className="ja-input"
                  />
                </div>
              </div>

              <ImageUploader
                ref={uploaderRef}
                label="Logo Image"
                value={form.img_url}
                onChange={(url) => setForm((prev) => ({ ...prev, img_url: url }))}
                uploadOnSelect={false}
                cloudName={cloudName}
                uploadPreset={uploadPreset}
              />

              <div className="flex justify-end gap-2 pt-4 border-t border-hairline">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="ja-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="ja-btn-primary"
                >
                  {submitting
                    ? "Saving..."
                    : editingId
                    ? "Save Changes"
                    : "Create University"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
          <div className="ja-modal max-w-md space-y-4">
            <h2 className="text-lg font-semibold text-black">
              Delete University?
            </h2>
            <p className="text-sm text-black-muted">
              Are you sure you want to remove{" "}
              <span className="font-semibold text-black">
                {deleteTarget.name} ({deleteTarget.nic_name})
              </span>
              ? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="ja-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="ja-btn-danger-solid"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}