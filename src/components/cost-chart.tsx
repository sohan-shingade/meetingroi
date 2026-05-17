"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface CostChartProps {
  data: { date: string; cost: number; meetings: number }[];
}

export function CostChart({ data }: CostChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e1e3a" />
        <XAxis
          dataKey="date"
          tick={{ fill: "#5a5a72", fontSize: 11, fontFamily: "var(--font-mono)" }}
          axisLine={{ stroke: "#1e1e3a" }}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: "#5a5a72", fontSize: 11, fontFamily: "var(--font-mono)" }}
          tickFormatter={(v) => `$${v}`}
          axisLine={{ stroke: "#1e1e3a" }}
          tickLine={false}
        />
        <Tooltip
          content={({ active, payload, label }) => {
            if (!active || !payload?.length) return null;
            return (
              <div className="border border-[#1e1e3a] bg-[#0f0f22] p-3" style={{ fontFamily: "var(--font-mono)" }}>
                <p className="text-xs text-[#6a6a8a]">{label}</p>
                <p className="text-sm text-[#34d399] font-semibold">
                  ${payload[0].value?.toLocaleString()}
                </p>
                <p className="text-xs text-[#5a5a72]">
                  {payload[0].payload.meetings} meetings
                </p>
              </div>
            );
          }}
        />
        <Bar
          dataKey="cost"
          fill="#34d399"
          radius={[0, 0, 0, 0]}
          maxBarSize={32}
          opacity={0.85}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
