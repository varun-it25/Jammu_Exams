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
      setLoading(true);
      setFetchError(null);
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
    void fetchUniversities(controller.signal);
    return () => controller.abort();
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
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Universities</h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage registered universities, codes, logos, and campus locations.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void fetchUniversities()}
              disabled={loading}
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer disabled:opacity-50"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition cursor-pointer"
            >
              + Add University
            </button>
          </div>
        </div>

        {/* Fetch Error Banner */}
        {fetchError && (
          <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{fetchError}</span>
            <button
              type="button"
              onClick={() => void fetchUniversities()}
              className="font-medium underline ml-4 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Search & Stats */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, code, short name, location, or year..."
            className="w-full sm:max-w-md rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
          <div className="text-sm text-slate-500">
            Showing{" "}
            <span className="font-semibold text-slate-800">
              {filteredUniversities.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-slate-800">
              {universities.length}
            </span>{" "}
            universities
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">University</th>
                  <th className="py-3.5 px-4">Code</th>
                  <th className="py-3.5 px-4">Short Name</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Est.</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 px-4 text-center text-slate-500"
                    >
                      Loading universities from {universitiesApiUrl}...
                    </td>
                  </tr>
                ) : filteredUniversities.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 px-4 text-center text-slate-500"
                    >
                      No universities found.
                    </td>
                  </tr>
                ) : (
                  filteredUniversities.map((uni) => (
                    <tr
                      key={uni._id}
                      className="hover:bg-slate-50/70 transition"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={uni.img_url || "/placeholder-uni.png"}
                            alt={uni.name}
                            className="h-11 w-11 rounded-lg object-contain bg-white border border-slate-200 p-1 shrink-0"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display =
                                "none";
                            }}
                          />
                          <div>
                            <div className="font-semibold text-slate-900">
                              {uni.name}
                            </div>
                            <div className="text-xs text-slate-400 font-mono">
                              {uni._id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-mono font-medium text-slate-800">
                          {uni.code}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                          {uni.nic_name}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {uni.location}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {uni.established_at ?? "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(uni)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition mr-2 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(uni)}
                          className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 transition cursor-pointer"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold">
                {editingId ? "Edit University" : "Add University"}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="text-slate-400 hover:text-slate-600 text-xl leading-none cursor-pointer disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  University Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Cluster University of Jammu"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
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
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Established Year
                  </label>
                  <input
                    type="number"
                    value={form.established_at}
                    onChange={(e) =>
                      setForm({ ...form, established_at: e.target.value })
                    }
                    placeholder="2016"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Area *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.area}
                    onChange={(e) => setForm({ ...form, area: e.target.value })}
                    placeholder="Canal Road, Jewel"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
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
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) =>
                      setForm({ ...form, state: e.target.value })
                    }
                    placeholder="Jammu and Kashmir"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Latitude
                  </label>
                  <input
                    type="text"
                    value={form.lat}
                    onChange={(e) => setForm({ ...form, lat: e.target.value })}
                    placeholder="32.7249"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Longitude
                  </label>
                  <input
                    type="text"
                    value={form.long}
                    onChange={(e) => setForm({ ...form, long: e.target.value })}
                    placeholder="74.8521"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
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

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Delete University?
            </h2>
            <p className="text-sm text-slate-600">
              Are you sure you want to remove{" "}
              <span className="font-semibold text-slate-900">
                {deleteTarget.name} ({deleteTarget.nic_name})
              </span>
              ? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 transition cursor-pointer"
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