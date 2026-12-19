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

  const [state, setState] = useState<PapersApiState>(initialState);

  useEffect(() => {
    let active = true;
    setState(initialState);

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
      if (active) setState(res);
    });

    return () => {
      active = false;
    };
  }, [collegeId, page, size, subject, examType, subjectType, year, semester, endpoint]);

  return state;
}
