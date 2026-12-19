import { NextResponse, connection } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  await connection();

  try {

    const rawPapers = await db
      .collection("papers")
      .find({})
      .toArray();

    const papers = rawPapers.map((paper) => ({
      _id: paper._id.toString(),
      code: paper.code,
      uni_code: paper.uni_code,
      col_code: paper.col_code,
      sub_code: paper.sub_code,
      sub_name: paper.sub_name,
      semester: paper.semester,
      acd_year: paper.acd_year,
      included: paper.included,
      exam_type: paper.exam_type,
      file_url: paper.file_url,
      preview_url: paper.preview_url,
    }));

    return NextResponse.json(papers, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch papers:", error);
    return NextResponse.json(
      { error: "Failed to fetch data from database" },
      { status: 500 }
    );
  }
}