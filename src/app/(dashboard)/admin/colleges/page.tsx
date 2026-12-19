import React from "react";
import AdminCollegesClient from "./AdminCollegesClient";

export default function AdminCollegesPage() {
  const apiBaseUrl = (
    process.env.NEXT_PUBLIC_API_BASE_URL || process.env.API_BASE_URL || ""
  ).replace(/\/+$/, "");
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || "";
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET || "";

  return (
    <AdminCollegesClient
      apiBaseUrl={apiBaseUrl}
      cloudName={cloudName}
      uploadPreset={uploadPreset}
    />
  );
}