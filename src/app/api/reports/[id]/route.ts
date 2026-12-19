import { NextResponse } from "next/server";
import { getReport } from "@/lib/reports/reportStore";

const ID_REGEX = /^[a-zA-Z0-9_-]{1,120}$/;

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cleanId = id?.trim() ?? "";

  if (!ID_REGEX.test(cleanId)) {
    return NextResponse.json({ error: "Invalid report ID" }, { status: 400 });
  }

  const report = await getReport(cleanId);
  if (!report) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  return NextResponse.json({ report }, { status: 200 });
}