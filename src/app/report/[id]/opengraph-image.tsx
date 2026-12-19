import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "linear-gradient(135deg, #060913 0%, #0f172a 60%, #16233b 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "12px",
              background: "linear-gradient(135deg, #9333ea, #22d3ee)",
            }}
          />
          <span style={{ fontSize: "30px", fontWeight: 700 }}>TokenPilot</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <span style={{ fontSize: "20px", color: "#22d3ee", letterSpacing: "0.08em" }}>
            SHAREABLE LLM COST REPORT · {id.toUpperCase()}
          </span>
          <h1 style={{ fontSize: "56px", fontWeight: 800, margin: 0, lineHeight: 1.1 }}>
            Non-Overlapping Token Optimization
          </h1>
          <p style={{ fontSize: "26px", color: "#cbd5e1", margin: 0 }}>
            Downgrade · Prompt Caching · Batch API · Intelligent Routing
          </p>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "20px", color: "#94a3b8" }}>
          <span>6 Providers · Public-Safe View</span>
          <span>Meterline Take-Home</span>
        </div>
      </div>
    ),
    size
  );
}