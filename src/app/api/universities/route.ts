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
    const rawUniversities = await db
      .collection("universities")
      .find({})
      .toArray();

    const universities = rawUniversities.map((university) => {
      const loc =
        university.location && typeof university.location === "object"
          ? (university.location as LocationDoc)
          : undefined;

      return {
        _id: university._id.toString(),
        code: university.code ?? "",
        name: university.name ?? "",
        nic_name: university.nic_name ?? "",
        img_url: university.img_url ?? "",
        established_at:
          typeof university.established_at === "number"
            ? university.established_at
            : undefined,
        location_obj: {
          state: loc?.state ?? "",
          district: loc?.district ?? "",
          area: loc?.area ?? "",
          long: loc?.long ?? "",
          lat: loc?.lat ?? "",
        },
        location: formatLocation(university.location),
      };
    });

    return NextResponse.json(universities, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch universities:", error);
    return NextResponse.json(
      { error: "Failed to fetch data from database" },
      { status: 500 }
    );
  }
}