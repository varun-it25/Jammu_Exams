import { College, CollegesApi } from "../types/college.type";

export async function getColleges(endpoint = "/api/colleges"): Promise<CollegesApi> {
    try {
        const res = await fetch(endpoint);
        if (!res.ok) {
            return {
                loading: false,
                statusCode: res.status,
                success: false,
                data: null,
                error: "Failed to load colleges",
            };
        }

        const data: College[] = await res.json();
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