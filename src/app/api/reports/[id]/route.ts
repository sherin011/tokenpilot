import { NextResponse } from "next/server";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cleanId = id?.trim();

  if (!cleanId || cleanId.length > 120) {
    return NextResponse.json({ error: "Invalid report ID" }, { status: 400 });
  }

  return NextResponse.json(
    {
      id: cleanId,
      persistedOnServer: false,
      message:
        "Reports are currently persisted client-side in localStorage; wire a DB adapter here for cross-device lookups.",
    },
    { status: 200 }
  );
}