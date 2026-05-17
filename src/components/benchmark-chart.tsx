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
} from "recharts";

interface BenchmarkEntry {
  name: string;
  totalCost: number;
  totalHours: number;
  meetingCount: number;
  avgRating: number;
}

export function BenchmarkChart() {
  const [data, setData] = useState<BenchmarkEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/analytics/benchmarks", { signal: controller.signal })
      .then((res) => res.json())
      .then((d) => setData(d.benchmarks || []))
      .catch((e) => { if (e.name !== 'AbortError') console.error(e); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
          <div className="animate-pulse space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-10 bg-[#161630] rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-12 text-center space-y-4">
        <p className="text-lg font-semibold">No benchmark data available yet</p>
        <p className="text-sm text-[#6a6a8a] max-w-md mx-auto">
          Team performance benchmarks will appear here once your team has synced meetings
          and departments are configured. Set up departments in Settings to compare costs across teams.
        </p>
        <a
          href="/dashboard/settings"
          className="inline-block px-6 py-2.5 border border-[#34d399] text-[#34d399] text-xs font-bold tracking-wider uppercase rounded-none hover:bg-[#34d399]/10 transition-colors"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          GO TO SETTINGS
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Horizontal bar chart */}
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <h3
          className="text-xs text-[#5a5a72] tracking-widest uppercase mb-6"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Cost by Department
        </h3>
        <ResponsiveContainer width="100%" height={Math.max(200, data.length * 50)}>
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 5, right: 20, left: 5, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#1e1e3a" />
            <XAxis
              type="number"
              tick={{
                fill: "#5a5a72",
                fontSize: 11,
                fontFamily: "var(--font-mono)",
              }}
              tickFormatter={(v) => `$${v.toLocaleString()}`}
              axisLine={{ stroke: "#1e1e3a" }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              tick={{
                fill: "#6a6a8a",
                fontSize: 11,
                fontFamily: "var(--font-mono)",
              }}
              axisLine={{ stroke: "#1e1e3a" }}
              tickLine={false}
              width={100}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const entry = payload[0].payload as BenchmarkEntry;
                return (
                  <div
                    className="border border-[#1e1e3a] bg-[#0f0f22] p-3"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    <p className="text-xs text-[#6a6a8a] mb-1">{entry.name}</p>
                    <p className="text-sm text-[#34d399] font-semibold">
                      ${entry.totalCost.toLocaleString()}
                    </p>
                    <p className="text-xs text-[#5a5a72]">
                      {entry.meetingCount} meetings &middot;{" "}
                      {entry.totalHours.toFixed(1)}h
                    </p>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="totalCost"
              fill="#34d399"
              radius={[0, 0, 0, 0]}
              maxBarSize={28}
              opacity={0.85}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detail table */}
      <div className="border border-[#1e1e3a] bg-[#0f0f22] overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#1e1e3a]">
              {["Department", "Meetings", "Hours", "Total Cost", "Avg Rating"].map(
                (header) => (
                  <th
                    key={header}
                    className="px-4 py-3 text-left text-[10px] text-[#5a5a72] tracking-widest uppercase"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {header}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {data.map((entry) => (
              <tr
                key={entry.name}
                className="border-b border-[#1e1e3a]/50 hover:bg-[#161630] transition-colors"
              >
                <td
                  className="px-4 py-3 text-sm text-[#e8e8f0]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {entry.name}
                </td>
                <td
                  className="px-4 py-3 text-sm text-[#6a6a8a]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {entry.meetingCount}
                </td>
                <td
                  className="px-4 py-3 text-sm text-[#6a6a8a]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {entry.totalHours.toFixed(1)}
                </td>
                <td
                  className="px-4 py-3 text-sm text-[#34d399] font-semibold"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  ${entry.totalCost.toLocaleString("en-US", { maximumFractionDigits: 0 })}
                </td>
                <td
                  className="px-4 py-3 text-sm text-[#6a6a8a]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {entry.avgRating > 0 ? entry.avgRating.toFixed(1) : "\u2014"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
