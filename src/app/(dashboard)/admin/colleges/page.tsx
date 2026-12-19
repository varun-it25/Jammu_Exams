import React from "react";
import AdminCollegesClient from "./AdminCollegesClient";

export default function AdminCollegesPage() {
  const apiBaseUrl = (
    process.env.API_BASE_URL || "http://localhost:3000"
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