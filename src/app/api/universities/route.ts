import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const rawUniversities = await db
      .collection("universities")
      .find({})
      .toArray();

    const coleges = rawUniversities.map((university) => ({
      _id: university._id.toString(),
      code: university.code,
      name: university.name,
      nic_name: university.nic_name,
      img_url: university.img_url,
      location: `${university.location.area}, ${university.location.district}`
    }));

    return NextResponse.json(coleges, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch universities:", error);
    return NextResponse.json(
      { error: "Failed to fetch data from database" },
      { status: 500 }
    );
  }
}