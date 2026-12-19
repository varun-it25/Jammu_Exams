import { useEffect, useState } from "react";
import { CollegesApi } from "@/app/types/college.type";
import { getColleges } from "@/app/services/college.service";

const initialState: CollegesApi = {
  loading: true,
  statusCode: 200,
  success: false,
  data: null,
  error: "",
};

export function useGetColleges(endpoint = "/api/colleges") {
  const [result, setResult] = useState<{
    key: string;
    state: CollegesApi;
  } | null>(null);

  useEffect(() => {
    let active = true;

    getColleges(endpoint).then((res) => {
      if (active) {
        setResult({ key: endpoint, state: res });
      }
    });

    return () => {
      active = false;
    };
  }, [endpoint]);

  if (!result || result.key !== endpoint) {
    return initialState;
  }

  return result.state;
}
