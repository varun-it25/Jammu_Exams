import React from "react";
import AdminUniversitiesClient from "./AdminUniversitiesClient";

export default function AdminUniversitiesPage() {
  const apiBaseUrl = (
    process.env.NEXT_PUBLIC_API_BASE_URL || process.env.API_BASE_URL || ""
  ).replace(/\/+$/, "");
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || "";
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET || "";

  return (
    <AdminUniversitiesClient
      apiBaseUrl={apiBaseUrl}
      cloudName={cloudName}
      uploadPreset={uploadPreset}
    />
  );
}