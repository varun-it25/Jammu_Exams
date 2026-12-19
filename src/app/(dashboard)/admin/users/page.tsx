import React from "react";
import AdminUsersClient from "./AdminUsersClient";

export default function AdminUsersPage() {
  const apiBaseUrl = (
    process.env.API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  return <AdminUsersClient apiBaseUrl={apiBaseUrl} />;
}