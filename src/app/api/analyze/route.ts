import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzePortfolio } from "@/lib/calculations/costEngine";
import { upsertReport } from "@/lib/reports/reportStore";
import { analyzeRequestSchema } from "@/lib/validation/workloadSchema";

const analyzeBodySchema = analyzeRequestSchema.extend({
  reportId: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-zA-Z0-9_-]+$/, "Invalid reportId format")
    .optional(),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON request body" },
      { status: 400 }
    );
  }

  const parsed = analyzeBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid workload payload",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 422 }
    );
  }

  const portfolio = analyzePortfolio(parsed.data.workloads);
  let persisted = false;

  if (parsed.data.reportId) {
    await upsertReport(parsed.data.reportId, portfolio);
    persisted = true;
  }

  return NextResponse.json(
    {
      reportId: parsed.data.reportId ?? null,
      persisted,
      portfolio,
    },
    { status: 200 }
  );
}