import { NextResponse } from "next/server";
import { getReport, recordReportShare } from "@/lib/reports/reportStore";
import { shareReportRequestSchema } from "@/lib/validation/workloadSchema";

const ID_REGEX = /^[a-zA-Z0-9_-]{1,120}$/;

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cleanId = id?.trim() ?? "";

  if (!ID_REGEX.test(cleanId)) {
    return NextResponse.json({ error: "Invalid report ID" }, { status: 400 });
  }

  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = shareReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid share request",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 422 }
    );
  }

  const existing = await getReport(cleanId);
  if (!existing) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  const shareRecord = await recordReportShare(cleanId, parsed.data);

  return NextResponse.json(
    {
      reportId: cleanId,
      shareId: shareRecord?.shareId ?? null,
      shareCount: shareRecord?.shareCount ?? 1,
      sharePath: `/report/${encodeURIComponent(cleanId)}`,
      recipientEmail: parsed.data.recipientEmail ?? null,
      delivered: false,
      note: "Share recorded server-side; attach Resend/Postmark to send direct email invites.",
    },
    { status: 200 }
  );
}