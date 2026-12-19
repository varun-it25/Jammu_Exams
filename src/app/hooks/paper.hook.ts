// paper.hook.ts
"use client";

import { useEffect, useState } from "react";
import { getPapers, type PaperFilters } from "@/app/services/paper.service";
import type { PapersApiState } from "@/app/types/paper.type";

const initialState: PapersApiState = {
  loading: true,
  statusCode: 200,
  success: false,
  data: null,
  error: "",
};

export function useGetPapers(
  collegeId?: string,
  filters: PaperFilters = {}
) {
  const {
    page = 1,
    size = 10,
    subject = "",
    examType = "ALL",
    subjectType = "ALL",
    year = "ALL",
    semester = "ALL",
    endpoint = "/api/papers/college",
  } = filters;

  const requestKey = [
    collegeId ?? "",
    page,
    size,
    subject,
    examType,
    subjectType,
    year,
    semester,
    endpoint,
  ].join("|");

  const [result, setResult] = useState<{
    key: string;
    state: PapersApiState;
  } | null>(null);

  useEffect(() => {
    let active = true;

    getPapers(collegeId, {
      page,
      size,
      subject,
      examType,
      subjectType,
      year,
      semester,
      endpoint,
    }).then((res) => {
      if (active) {
        setResult({ key: requestKey, state: res });
      }
    });

    return () => {
      active = false;
    };
  }, [
    collegeId,
    page,
    size,
    subject,
    examType,
    subjectType,
    year,
    semester,
    endpoint,
    requestKey,
  ]);

  if (!result || result.key !== requestKey) {
    return initialState;
  }

  return result.state;
}
