import React from "react";
import AdminSettingsClient from "./AdminSettingsClient";

export default function AdminSettingsPage() {
  const apiBaseUrl = (
    process.env.API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");
  const cloudName =
    process.env.CLOUDINARY_CLOUD_NAME ||
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    "";
  const uploadPreset =
    process.env.CLOUDINARY_UPLOAD_PRESET ||
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ||
    "";

  return (
    <AdminSettingsClient
      apiBaseUrl={apiBaseUrl}
      cloudName={cloudName}
      uploadPreset={uploadPreset}
    />
  );
}