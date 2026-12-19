"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface LeverTotals {
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
}

interface SavingsChartProps {
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  leverTotals: LeverTotals;
}

function formatUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(value);
}

export function SavingsChart({
  currentMonthlyCost,
  optimizedMonthlyCost,
  leverTotals,
}: SavingsChartProps) {
  const comparisonData = [
    { name: "Current", amount: Number(currentMonthlyCost.toFixed(2)) },
    { name: "Optimized", amount: Number(optimizedMonthlyCost.toFixed(2)) },
  ];

  const leverData = [
    { lever: "Downgrade", savings: Number(leverTotals.downgradeSavings.toFixed(2)) },
    { lever: "Caching", savings: Number(leverTotals.cachingSavings.toFixed(2)) },
    { lever: "Batch", savings: Number(leverTotals.batchSavings.toFixed(2)) },
    { lever: "Routing", savings: Number(leverTotals.routingSavings.toFixed(2)) },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 print:hidden">
      <div className="rounded-xl border border-white/[0.07] bg-[#0F172A] p-4">
        <p className="mb-3 text-xs font-medium text-slate-300">
          Monthly Spend Comparison (USD)
        </p>
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
              <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 12 }} />
              <YAxis
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                tickFormatter={(v) => formatUsd(Number(v))}
                width={72}
              />
              <Tooltip
                formatter={(value) => [formatUsd(Number(value)), "Monthly Spend"]}
                contentStyle={{
                  backgroundColor: "#0B1120",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: "10px",
                  color: "#f8fafc",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="amount" fill="#22d3ee" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-white/[0.07] bg-[#0F172A] p-4">
        <p className="mb-3 text-xs font-medium text-slate-300">
          Savings by Optimization Lever (USD/mo)
        </p>
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={leverData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
              <XAxis dataKey="lever" tick={{ fill: "#94a3b8", fontSize: 12 }} />
              <YAxis
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                tickFormatter={(v) => formatUsd(Number(v))}
                width={72}
              />
              <Tooltip
                formatter={(value) => [formatUsd(Number(value)), "Monthly Savings"]}
                contentStyle={{
                  backgroundColor: "#0B1120",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: "10px",
                  color: "#f8fafc",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="savings" fill="#a855f7" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
