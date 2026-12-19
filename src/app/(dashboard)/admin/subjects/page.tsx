import AdminSubjectsClient from "./AdminSubjectsClient";

export default function AdminSubjectsPage() {
  const apiBaseUrl = (
    process.env.API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  return <AdminSubjectsClient apiBaseUrl={apiBaseUrl} />;
}