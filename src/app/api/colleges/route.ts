import { NextResponse, connection } from "next/server";
import { db } from "@/lib/db";

interface LocationDoc {
  state?: string;
  district?: string;
  area?: string;
  long?: string;
  lat?: string;
}

function formatLocation(location: unknown): string {
  if (typeof location === "string") return location.trim();
  if (location && typeof location === "object") {
    const loc = location as LocationDoc;
    return [loc.area, loc.district]
      .map((part) => (typeof part === "string" ? part.trim() : ""))
      .filter(Boolean)
      .join(", ");
  }
  return "";
}

export async function GET() {
  await connection();

  try {
    const rawColleges = await db.collection("colleges").find({}).toArray();

    const colleges = rawColleges.map((college) => {
      const loc =
        college.location && typeof college.location === "object"
          ? (college.location as LocationDoc)
          : undefined;

      return {
        _id: college._id.toString(),
        code: college.code ?? "",
        uni_code: college.uni_code ?? "",
        name: college.name ?? "",
        nic_name: college.nic_name ?? "",
        img_url: college.img_url ?? "",
        location_obj: {
          state: loc?.state ?? "",
          district: loc?.district ?? "",
          area: loc?.area ?? "",
          long: loc?.long ?? "",
          lat: loc?.lat ?? "",
        },
        location: formatLocation(college.location),
      };
    });

    return NextResponse.json(colleges, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch colleges:", error);
    return NextResponse.json(
      { error: "Failed to fetch colleges from database" },
      { status: 500 }
    );
  }
}