import { ImageResponse } from "next/og";
import { formatReportMoney, getSavedReport } from "@/app/lib/reports";

function imageMoney(value: number) {
  const exact = formatReportMoney(value);
  // Very large estimates should still fit inside the image.
  if (exact.length <= 15) return exact;
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const results = await getSavedReport(id);
    if (!results) return new Response("Report not found", { status: 404 });
    const annual = imageMoney(results.totalSavings * 12);
    const monthly = imageMoney(results.totalSavings);
    const percent = `${results.savingsPercentage.toFixed(1)}%`;

    return new ImageResponse(
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, background: "#052e2a", color: "#fff", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid #37766a", paddingBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 50, height: 50, borderRadius: 12, background: "#a7f3d0", color: "#052e2a", fontSize: 29, fontWeight: 800 }}>T</div>
            <div style={{ fontSize: 34, fontWeight: 700 }}>TokenLens</div>
          </div>
          <div style={{ fontSize: 22, color: "#a7f3d0" }}>LLM COST REPORT</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ fontSize: 31, color: "#a7f3d0" }}>Estimated annual savings</div>
          <div style={{ fontSize: annual.length > 12 ? 75 : 104, fontWeight: 800, letterSpacing: -3, color: "#fff" }}>{annual}</div>
          <div style={{ display: "flex", gap: 18, alignItems: "center", fontSize: 27, color: "#d1fae5" }}>
            <div>{`${monthly} per month`}</div>
            <div style={{ display: "flex", background: "#16614f", padding: "8px 16px", borderRadius: 10 }}>{`${percent} savings`}</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 18 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: 22, border: "1px solid #37766a", borderRadius: 16 }}>
            <div style={{ fontSize: 19, color: "#a7f3d0" }}>Current monthly cost</div>
            <div style={{ fontSize: 33, fontWeight: 700, marginTop: 5 }}>{imageMoney(results.totalBaselineCost)}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: 22, border: "1px solid #37766a", borderRadius: 16 }}>
            <div style={{ fontSize: 19, color: "#a7f3d0" }}>Optimized monthly cost</div>
            <div style={{ fontSize: 33, fontWeight: 700, marginTop: 5 }}>{imageMoney(results.totalOptimizedCost)}</div>
          </div>
        </div>
        <div style={{ color: "#a7f3d0", fontSize: 19 }}>Estimates based on saved workload and pricing assumptions</div>
      </div>,
      { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=3600", "X-Robots-Tag": "noindex" } },
    );
  } catch {
    return new Response("Report image is temporarily unavailable", { status: 503 });
  }
}
