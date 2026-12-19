"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ImageUploader,
  type ImageUploaderHandle,
} from "@/app/components/image-uploader";

export interface CollegeLocation {
  state: string;
  district: string;
  area: string;
  long: string;
  lat: string;
}

export interface UniversityOption {
  _id: string;
  code: string;
  name: string;
  nic_name: string;
}

export interface College {
  _id: string;
  code: string;
  uni_code: string;
  name: string;
  nic_name: string;
  img_url: string;
  location_obj?: CollegeLocation;
  location: string;
}

interface AdminCollegesClientProps {
  apiBaseUrl: string;
  cloudName: string;
  uploadPreset: string;
}

interface FormState {
  code: string;
  uni_code: string;
  name: string;
  nic_name: string;
  img_url: string;
  area: string;
  district: string;
  state: string;
  lat: string;
  long: string;
}

const EMPTY_FORM: FormState = {
  code: "",
  uni_code: "",
  name: "",
  nic_name: "",
  img_url: "",
  area: "",
  district: "",
  state: "Jammu and Kashmir",
  lat: "",
  long: "",
};

function parseCollegesResponse(data: unknown): College[] {
  if (Array.isArray(data)) return data as College[];
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (Array.isArray(record.colleges)) {
      return record.colleges as College[];
    }
    if (Array.isArray(record.data)) {
      return record.data as College[];
    }
  }
  return [];
}

function parseUniversitiesResponse(data: unknown): UniversityOption[] {
  const rawList = Array.isArray(data)
    ? data
    : data && typeof data === "object"
    ? Array.isArray((data as Record<string, unknown>).universities)
      ? ((data as Record<string, unknown>).universities as unknown[])
      : Array.isArray((data as Record<string, unknown>).data)
      ? ((data as Record<string, unknown>).data as unknown[])
      : []
    : [];

  return rawList
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      _id: String(item._id ?? ""),
      code: String(item.code ?? "").trim().toUpperCase(),
      name: String(item.name ?? "").trim(),
      nic_name: String(item.nic_name ?? "").trim(),
    }))
    .filter((u) => Boolean(u.code));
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

export default function AdminCollegesClient({
  apiBaseUrl,
  cloudName,
  uploadPreset,
}: AdminCollegesClientProps) {
  const cleanBaseUrl = apiBaseUrl.replace(/\/+$/, "");
  const collegesApiUrl = `${cleanBaseUrl}/api/colleges`;
  const createCollegeApiUrl = `${collegesApiUrl}/create`;
  const universitiesApiUrl = `${cleanBaseUrl}/api/universities`;

  const [colleges, setColleges] = useState<College[]>([]);
  const [universities, setUniversities] = useState<UniversityOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingUniversities, setLoadingUniversities] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<College | null>(null);

  const uploaderRef = useRef<ImageUploaderHandle>(null);

  const universityMap = useMemo(() => {
    const map = new Map<string, UniversityOption>();
    for (const uni of universities) {
      map.set(uni.code.toUpperCase(), uni);
    }
    return map;
  }, [universities]);

  const fetchUniversities = useCallback(
    async (signal?: AbortSignal) => {
      setLoadingUniversities(true);
      try {
        const res = await fetch(universitiesApiUrl, {
          cache: "no-store",
          signal,
        });
        const data: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(
            data && typeof data === "object" && "error" in data
              ? String((data as { error?: string }).error)
              : `Failed to fetch universities (${res.status})`
          );
        }
        const parsed = parseUniversitiesResponse(data);
        setUniversities(parsed);
        setForm((prev) =>
          prev.uni_code || parsed.length === 0
            ? prev
            : { ...prev, uni_code: parsed[0].code }
        );
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        console.error("Could not load universities for dropdown:", err);
      } finally {
        setLoadingUniversities(false);
      }
    },
    [universitiesApiUrl]
  );

  const fetchColleges = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setFetchError(null);
      try {
        const res = await fetch(collegesApiUrl, {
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
              : `Failed to fetch colleges (${res.status})`;
          throw new Error(message);
        }
        setColleges(parseCollegesResponse(data));
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setFetchError(
          err instanceof Error ? err.message : "Could not load colleges."
        );
      } finally {
        setLoading(false);
      }
    },
    [collegesApiUrl]
  );

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      fetchColleges(controller.signal),
      fetchUniversities(controller.signal),
    ]);
    return () => controller.abort();
  }, [fetchColleges, fetchUniversities]);

  const filteredColleges = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return colleges;
    return colleges.filter((c) => {
      const uniName = universityMap.get(c.uni_code.toUpperCase())?.name ?? "";
      return (
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.uni_code.toLowerCase().includes(q) ||
        uniName.toLowerCase().includes(q) ||
        c.nic_name.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
      );
    });
  }, [colleges, search, universityMap]);

  function openCreateModal() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      uni_code: universities[0]?.code ?? "",
    });
    setError(null);
    setIsModalOpen(true);
    uploaderRef.current?.reset();
  }

  function openEditModal(college: College) {
    const fallback = splitLocationFallback(college.location);
    setEditingId(college._id);
    setForm({
      code: college.code,
      uni_code: college.uni_code,
      name: college.name,
      nic_name: college.nic_name,
      img_url: college.img_url,
      area: college.location_obj?.area || fallback.area,
      district: college.location_obj?.district || fallback.district,
      state: college.location_obj?.state || fallback.state,
      lat: college.location_obj?.lat || "",
      long: college.location_obj?.long || "",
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
    const uni_code = form.uni_code.trim().toUpperCase();
    const name = form.name.trim();
    const nic_name = form.nic_name.trim();
    const area = form.area.trim();
    const district = form.district.trim();
    const state = form.state.trim();
    const lat = form.lat.trim();
    const long = form.long.trim();

    if (!uni_code || !name || !nic_name || !area || !district) {
      setError(
        "University Code, Name, Short Name, Area, and District are required."
      );
      return;
    }

    setSubmitting(true);
    try {
      const uploadedOrExistingUrl =
        (await uploaderRef.current?.uploadPendingFile()) ?? form.img_url.trim();

      const locationObj: CollegeLocation = {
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
          uni_code,
          name,
          nic_name,
          img_url: uploadedOrExistingUrl,
          location: locationObj,
        };

        const res = await fetch(`${collegesApiUrl}/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatePayload),
        });
        const data: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(
            data && typeof data === "object" && "error" in data
              ? String((data as { error?: string }).error)
              : "Failed to update college."
          );
        }
        const updatedCollege: College =
          data && typeof data === "object" && "college" in data
            ? ((data as { college: College }).college ?? {
                _id: editingId,
                code,
                uni_code,
                name,
                nic_name,
                img_url: uploadedOrExistingUrl,
                location_obj: locationObj,
                location: formattedLoc,
              })
            : {
                _id: editingId,
                code,
                uni_code,
                name,
                nic_name,
                img_url: uploadedOrExistingUrl,
                location_obj: locationObj,
                location: formattedLoc,
              };

        setColleges((prev) =>
          prev.map((c) => (c._id === editingId ? updatedCollege : c))
        );
      } else {
        const createPayload = {
          uni_code,
          name,
          nic_name,
          img_url: uploadedOrExistingUrl,
          location: locationObj,
        };

        const res = await fetch(createCollegeApiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(createPayload),
        });
        const data: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(
            data && typeof data === "object" && "error" in data
              ? String((data as { error?: string }).error)
              : "Failed to create college."
          );
        }
        const createdCollege: College =
          data && typeof data === "object" && "college" in data
            ? ((data as { college: College }).college ?? {
                _id: crypto.randomUUID().replace(/-/g, "").slice(0, 24),
                code: "",
                uni_code,
                name,
                nic_name,
                img_url: uploadedOrExistingUrl,
                location_obj: locationObj,
                location: formattedLoc,
              })
            : {
                _id: crypto.randomUUID().replace(/-/g, "").slice(0, 24),
                code: "",
                uni_code,
                name,
                nic_name,
                img_url: uploadedOrExistingUrl,
                location_obj: locationObj,
                location: formattedLoc,
              };

        setColleges((prev) => [createdCollege, ...prev]);
      }

      uploaderRef.current?.reset();
      setIsModalOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save college.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const targetId = deleteTarget._id;
    try {
      const res = await fetch(`${collegesApiUrl}/${targetId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data: unknown = await res.json().catch(() => null);
        throw new Error(
          data && typeof data === "object" && "error" in data
            ? String((data as { error?: string }).error)
            : "Failed to delete college."
        );
      }
      setColleges((prev) => prev.filter((c) => c._id !== targetId));
      setDeleteTarget(null);
    } catch (err: unknown) {
      setFetchError(
        err instanceof Error ? err.message : "Could not delete college."
      );
      setDeleteTarget(null);
    }
  }

  const hasCurrentUniOption =
    !form.uni_code || universityMap.has(form.uni_code.toUpperCase());

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Colleges</h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage affiliated colleges, university codes, logos, and campus
              locations.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                void Promise.all([fetchColleges(), fetchUniversities()]);
              }}
              disabled={loading || loadingUniversities}
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer disabled:opacity-50"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition cursor-pointer"
            >
              + Add College
            </button>
          </div>
        </div>

        {/* Fetch Error Banner */}
        {fetchError && (
          <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{fetchError}</span>
            <button
              type="button"
              onClick={() => void fetchColleges()}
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
            placeholder="Search by name, code, uni code, university name, or location..."
            className="w-full sm:max-w-md rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
          <div className="text-sm text-slate-500">
            Showing{" "}
            <span className="font-semibold text-slate-800">
              {filteredColleges.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-slate-800">
              {colleges.length}
            </span>{" "}
            colleges
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">College</th>
                  <th className="py-3.5 px-4">Code</th>
                  <th className="py-3.5 px-4">University</th>
                  <th className="py-3.5 px-4">Short Name</th>
                  <th className="py-3.5 px-4">Location</th>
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
                      Loading colleges from {collegesApiUrl}...
                    </td>
                  </tr>
                ) : filteredColleges.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 px-4 text-center text-slate-500"
                    >
                      No colleges found.
                    </td>
                  </tr>
                ) : (
                  filteredColleges.map((college) => {
                    const matchedUni = universityMap.get(
                      college.uni_code.toUpperCase()
                    );
                    return (
                      <tr
                        key={college._id}
                        className="hover:bg-slate-50/70 transition"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={college.img_url || "/placeholder-uni.png"}
                              alt={college.name}
                              className="h-11 w-11 rounded-lg object-contain bg-white border border-slate-200 p-1 shrink-0"
                              onError={(e) => {
                                (
                                  e.currentTarget as HTMLImageElement
                                ).style.display = "none";
                              }}
                            />
                            <div>
                              <div className="font-semibold text-slate-900">
                                {college.name}
                              </div>
                              <div className="text-xs text-slate-400 font-mono">
                                {college._id}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-mono font-medium text-slate-800">
                            {college.code}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-mono font-medium text-emerald-700">
                            <span>{college.uni_code}</span>
                          </div>
                          {matchedUni?.name && (
                            <div className="text-xs text-slate-500 mt-0.5">
                              {matchedUni.name}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                            {college.nic_name}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {college.location}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditModal(college)}
                            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition mr-2 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(college)}
                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 transition cursor-pointer"
                          >
                            Delete
                          </button>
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

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold">
                {editingId ? "Edit College" : "Add College"}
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
                  University (uni_code) *
                </label>
                <select
                  required
                  disabled={loadingUniversities}
                  value={form.uni_code}
                  onChange={(e) =>
                    setForm({ ...form, uni_code: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 disabled:bg-slate-100"
                >
                  <option value="">
                    {loadingUniversities
                      ? "Loading universities..."
                      : "Select a university"}
                  </option>
                  {!hasCurrentUniOption && (
                    <option value={form.uni_code}>{form.uni_code}</option>
                  )}
                  {universities.map((uni) => (
                    <option key={uni._id || uni.code} value={uni.code}>
                      {uni.code} — {uni.name}
                      {uni.nic_name ? ` (${uni.nic_name})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  College Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Government College for Women"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              
              <div className="grid grid-cols-1 gap-4">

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
                    placeholder="GCW Prade"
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
                    placeholder="Prade"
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
                    placeholder="32.7377"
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
                    placeholder="74.8656"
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
                    : "Create College"}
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
              Delete College?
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