// paper.service.ts
import type { PapersApiState, PapersData } from "@/app/types/paper.type";

export interface PaperFilters {
  page?: number;
  size?: number;
  subject?: string;
  examType?: string;
  subjectType?: string;
  year?: string;
  semester?: string;
  endpoint?: string;
}

export async function getPapers(
  collegeCode?: string,
  filters: PaperFilters = {}
): Promise<PapersApiState> {
  const {
    page = 1,
    size = 10,
    subject = "",
    examType = "ALL",
    subjectType = "ALL",
    year = "ALL",
    semester = "ALL",
    endpoint = "/api/papers",
  } = filters;

  try {
    const code = encodeURIComponent(collegeCode || "");
    const params = new URLSearchParams({
      page: String(page),
      size: String(size),
    });

    if (subject.trim()) params.set("subject", subject.trim());
    if (examType && examType !== "ALL") params.set("examType", examType);
    if (subjectType && subjectType !== "ALL") params.set("subjectType", subjectType);
    if (year && year !== "ALL") params.set("year", year);
    if (semester && semester !== "ALL") params.set("semester", semester);

    const url = `${endpoint}/${code}?${params.toString()}`;
    const res = await fetch(url, { cache: "no-store" });

    if (!res.ok) {
      return {
        loading: false,
        statusCode: res.status,
        success: false,
        data: null,
        error: "Failed to load question papers",
      };
    }

    const data: PapersData = await res.json();
    return {
      loading: false,
      statusCode: res.status,
      success: true,
      data,
      error: "",
    };
  } catch (err) {
    return {
      loading: false,
      statusCode: 500,
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Something went wrong",
    };
  }
}
