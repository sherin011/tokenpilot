import { NextResponse } from "next/server";
import { shareReportRequestSchema } from "@/lib/validation/workloadSchema";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cleanId = id?.trim();

  if (!cleanId || cleanId.length > 120) {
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
      { status: 400 }
    );
  }

  return NextResponse.json(
    {
      reportId: cleanId,
      sharePath: `/report/${encodeURIComponent(cleanId)}`,
      recipientEmail: parsed.data.recipientEmail ?? null,
      delivered: false,
      note: "Share link ready; attach an email provider (Resend/Postmark) to send direct invites.",
    },
    { status: 200 }
  );
}