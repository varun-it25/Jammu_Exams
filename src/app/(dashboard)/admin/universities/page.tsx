import React from "react";
import AdminUniversitiesClient from "./AdminUniversitiesClient";

export default function AdminUniversitiesPage() {
  const apiBaseUrl = (
    process.env.API_BASE_URL || "http://localhost:3000"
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