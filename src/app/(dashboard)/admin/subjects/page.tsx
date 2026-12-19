import AdminSubjectsClient from "./AdminSubjectsClient";

export default function AdminSubjectsPage() {
  const apiBaseUrl = (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.API_BASE_URL ||
    ""
  ).replace(/\/+$/, "");

  return <AdminSubjectsClient apiBaseUrl={apiBaseUrl} />;
}