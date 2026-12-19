import { NextResponse } from "next/server";
import { analyzePortfolio } from "@/lib/calculations/costEngine";
import { parseAnalyzePayload } from "@/lib/validation/workloadSchema";

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    const parsed = parseAnalyzePayload(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid workload payload",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const portfolio = analyzePortfolio(parsed.data.workloads);
    return NextResponse.json({ portfolio }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON request body" },
      { status: 400 }
    );
  }
}
