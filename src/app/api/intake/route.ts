import { NextResponse } from "next/server";
import { z } from "zod";
import { extractWorkloadsFromPrompt } from "@/lib/ai/intakeExtractor";

const intakeRequestSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(5, "Please describe at least one workload")
    .max(4_000, "Prompt is too long (max 4,000 characters)"),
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

  const parsed = intakeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid intake prompt",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 422 }
    );
  }

  const result = await extractWorkloadsFromPrompt(parsed.data.prompt);
  return NextResponse.json(result, { status: 200 });
}