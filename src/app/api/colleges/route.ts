import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const rawColleges = await db
      .collection("colleges")
      .find({})
      .toArray();

    const coleges = rawColleges.map((college) => ({
      _id: college._id.toString(),
      code: college.code,
      name: college.name,
      nic_name: college.nic_name,
      img_url: college.img_url,
      location: `${college.location.area}, ${college.location.district}`
    }));

    return NextResponse.json(coleges, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch colleges:", error);
    return NextResponse.json(
      { error: "Failed to fetch data from database" },
      { status: 500 }
    );
  }
}