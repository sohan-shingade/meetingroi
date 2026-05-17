"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  MEETING_TYPE_LABELS,
  MEETING_TYPE_ICONS,
  type MeetingType,
} from "@/lib/meeting-classifier";

interface TypeBreakdown {
  type: string;
  meetingCount: number;
  totalHours: number;
  totalCost: number;
  avgRating: number | null;
  couldBeEmailPct: number;
}

interface CostByTypeData {
  period: { start: string; end: string };
  breakdown: TypeBreakdown[];
  totalCost: number;
}

export function CostByTypeChart() {
  const [data, setData] = useState<CostByTypeData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/analytics/cost-by-type", { signal: controller.signal })
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-[300px] bg-[#161630] animate-pulse" />
        <div className="h-[200px] bg-[#161630] animate-pulse" />
      </div>
    );
  }

  if (!data || data.breakdown.length === 0) {
    return (
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-12 text-center">
        <p
          className="text-[#5a5a72]"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Sync your calendar to see cost breakdown by meeting type
        </p>
      </div>
    );
  }

  const chartData = data.breakdown.map((b) => ({
    ...b,
    label: `${MEETING_TYPE_ICONS[b.type as MeetingType] ?? ".."} ${MEETING_TYPE_LABELS[b.type as MeetingType] ?? b.type}`,
  }));

  return (
    <div className="space-y-6">
      <ResponsiveContainer width="100%" height={Math.max(200, chartData.length * 40)}>
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 5, right: 60, left: 5, bottom: 5 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#1e1e3a"
            horizontal={false}
          />
          <XAxis
            type="number"
            tick={{
              fill: "#5a5a72",
              fontSize: 11,
              fontFamily: "var(--font-mono)",
            }}
            tickFormatter={(v) => `$${v}`}
            axisLine={{ stroke: "#1e1e3a" }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={140}
            tick={{
              fill: "#6a6a8a",
              fontSize: 11,
              fontFamily: "var(--font-mono)",
            }}
            axisLine={{ stroke: "#1e1e3a" }}
            tickLine={false}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload as TypeBreakdown & { label: string };
              return (
                <div
                  className="border border-[#1e1e3a] bg-[#0f0f22] p-3"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  <p className="text-xs text-[#6a6a8a]">{d.label}</p>
                  <p className="text-sm text-[#34d399] font-semibold">
                    ${d.totalCost.toLocaleString()}
                  </p>
                  <p className="text-xs text-[#5a5a72]">
                    {d.meetingCount} meetings &middot; {d.totalHours}h
                  </p>
                </div>
              );
            }}
          />
          <Bar dataKey="totalCost" fill="#34d399" maxBarSize={28} opacity={0.85} radius={[0, 2, 2, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={index} fill="#34d399" />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Summary table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs" style={{ fontFamily: "var(--font-mono)" }}>
          <thead>
            <tr className="text-[#5a5a72] border-b border-[#1e1e3a]">
              <th className="text-left py-2 pr-4">Type</th>
              <th className="text-right py-2 px-3">Meetings</th>
              <th className="text-right py-2 px-3">Hours</th>
              <th className="text-right py-2 px-3">Cost</th>
              <th className="text-right py-2 px-3">Avg Rating</th>
              <th className="text-right py-2 pl-3">Email%</th>
            </tr>
          </thead>
          <tbody>
            {data.breakdown.map((b) => (
              <tr
                key={b.type}
                className="border-b border-[#1e1e3a]/50 text-[#e8e8f0]"
              >
                <td className="py-2 pr-4">
                  <span className="text-[#34d399]">
                    {MEETING_TYPE_ICONS[b.type as MeetingType] ?? ".."}
                  </span>{" "}
                  {MEETING_TYPE_LABELS[b.type as MeetingType] ?? b.type}
                </td>
                <td className="text-right py-2 px-3">{b.meetingCount}</td>
                <td className="text-right py-2 px-3">{b.totalHours}</td>
                <td className="text-right py-2 px-3 text-[#34d399]">
                  ${b.totalCost.toLocaleString()}
                </td>
                <td className="text-right py-2 px-3">
                  {b.avgRating != null ? b.avgRating.toFixed(1) : "\u2014"}
                </td>
                <td className="text-right py-2 pl-3">
                  {b.couldBeEmailPct}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
