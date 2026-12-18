import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const rawSubjects = await db
      .collection("subjects")
      .find({})
      .toArray();

    const subjects = rawSubjects.map((subject) => ({
      _id: subject._id.toString(),
      code: subject.code,
      col_code: subject.col_code,
      deg_type: subject.deg_type,
      deg_name: subject.deg_name,
      name: subject.name,
      included : {
        major: subject.included.major,
        minor: subject.included.minor,
        sec: subject.included.sec,
        voc: subject.included.voc,
        md: subject.included.md,
        vac: subject.included.vac,
      }
    }));

    return NextResponse.json(subjects, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch subjects:", error);
    return NextResponse.json(
      { error: "Failed to fetch data from database" },
      { status: 500 }
    );
  }
}