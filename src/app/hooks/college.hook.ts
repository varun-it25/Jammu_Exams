import { useEffect, useState } from "react";
import { CollegesApi } from "@/app/types/college.type";
import { getColleges } from "@/app/services/college.service";

const initialState: CollegesApi = {
    loading: true,
    statusCode: 200,
    success: false,
    data: null,
    error: "",
}

export function useGetColleges(endpoint = "/api/colleges") {
    const [state, setState] = useState<CollegesApi>(initialState);

    useEffect(() => {
        let active = true;
        setState(initialState);
        getColleges(endpoint).then((res) => active && setState(res));
        return () => {
            active = false;
        };
    }, [endpoint]);

    return state;
}