"use client";

import { useEffect, useState } from "react";
import { formatCurrency } from "@/lib/utils";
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

interface PerPerson {
  name: string;
  email: string;
  meetingCount: number;
  totalHours: number;
  totalCost: number;
  avgRating: number | null;
}

interface ByType {
  type: string;
  label: string;
  count: number;
  cost: number;
}

interface TopOrganizer {
  name: string;
  email: string;
  meetingsCreated: number;
  avgRating: number | null;
  bestMeeting: string | null;
}

interface ManagerData {
  teamTotalCost: number;
  teamTotalHours: number;
  teamTotalMeetings: number;
  avgCostPerPerson: number;
  costPerUsefulHour: number | null;
  perPerson: PerPerson[];
  byType: ByType[];
  topOrganizers: TopOrganizer[];
}

function getStatus(hoursPerWeek: number): {
  label: string;
  color: string;
} {
  if (hoursPerWeek < 6) return { label: "HEALTHY", color: "#34d399" };
  if (hoursPerWeek <= 8) return { label: "WATCH", color: "#fbbf24" };
  return { label: "OVERLOADED", color: "#f87171" };
}

function ManagerSkeleton() {
  return (
    <div className="space-y-8">
      <div className="h-8 w-64 bg-[#161630] animate-pulse" />
      <div className="h-4 w-80 bg-[#161630] animate-pulse" />
      <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 bg-[#161630] animate-pulse" />
        ))}
      </div>
      <div className="h-[300px] bg-[#161630] animate-pulse" />
      <div className="h-[200px] bg-[#161630] animate-pulse" />
    </div>
  );
}

export default function ManagerPage() {
  const [data, setData] = useState<ManagerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/analytics/manager", { signal: controller.signal })
      .then((res) => {
        if (res.status === 403) {
          setForbidden(true);
          return null;
        }
        return res.json();
      })
      .then((d) => {
        if (d) setData(d);
      })
      .catch((e) => {
        if (e.name !== "AbortError") console.error(e);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (loading) return <ManagerSkeleton />;

  if (forbidden) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Manager Analytics</h1>
        </div>
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-12 text-center space-y-4">
          <p
            className="text-lg font-semibold text-[#e8e8f0]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            ACCESS RESTRICTED
          </p>
          <p className="text-sm text-[#6a6a8a] max-w-md mx-auto">
            This page is available to team owners. Create a team in Settings to unlock manager analytics.
          </p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  // Calculate useful hours for metric display
  const usefulHoursDisplay =
    data.costPerUsefulHour != null
      ? Math.round((data.teamTotalCost / data.costPerUsefulHour) * 10) / 10
      : null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Manager Analytics</h1>
        <p className="text-sm text-[#5a5a72] mt-1">
          Team meeting performance this month
        </p>
      </div>

      {/* Metric boxes */}
      <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-4">
        <MetricBox
          title="Total Spend"
          value={formatCurrency(data.teamTotalCost)}
          accent
        />
        <MetricBox
          title="Per Person"
          value={formatCurrency(data.avgCostPerPerson)}
        />
        <MetricBox
          title="Useful Hours"
          value={usefulHoursDisplay != null ? `${usefulHoursDisplay}h` : "\u2014"}
          subtitle={usefulHoursDisplay != null ? `of ${data.teamTotalHours}h total` : "No ratings yet"}
        />
        <MetricBox
          title="Cost/Useful Hour"
          value={
            data.costPerUsefulHour != null
              ? formatCurrency(data.costPerUsefulHour)
              : "\u2014"
          }
          subtitle={data.costPerUsefulHour != null ? "per useful hour" : "No rated meetings"}
        />
      </div>

      {/* Per-person meeting load table */}
      <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
        <p
          className="text-xs text-[#5a5a72] tracking-widest uppercase mb-5"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Per-Person Meeting Load
        </p>
        <div className="overflow-x-auto">
          <table
            className="w-full text-xs"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            <thead>
              <tr className="text-[#5a5a72] border-b border-[#1e1e3a]">
                <th className="text-left py-2 pr-4">Name</th>
                <th className="text-right py-2 px-3">Meetings</th>
                <th className="text-right py-2 px-3">Hours/wk</th>
                <th className="text-right py-2 px-3">Cost</th>
                <th className="text-right py-2 px-3">Avg Rating</th>
                <th className="text-right py-2 pl-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.perPerson.map((person) => {
                const hoursPerWeek =
                  Math.round((person.totalHours / 4) * 10) / 10;
                const status = getStatus(hoursPerWeek);
                return (
                  <tr
                    key={person.email}
                    className="border-b border-[#1e1e3a]/50 text-[#e8e8f0]"
                  >
                    <td className="py-2.5 pr-4">
                      <div>
                        <span className="text-[#e8e8f0]">{person.name}</span>
                        <span className="text-[#5a5a72] ml-2 text-[10px]">
                          {person.email}
                        </span>
                      </div>
                    </td>
                    <td className="text-right py-2.5 px-3">
                      {person.meetingCount}
                    </td>
                    <td className="text-right py-2.5 px-3">{hoursPerWeek}</td>
                    <td className="text-right py-2.5 px-3 text-[#34d399]">
                      {formatCurrency(person.totalCost)}
                    </td>
                    <td className="text-right py-2.5 px-3">
                      {person.avgRating != null
                        ? person.avgRating.toFixed(1)
                        : "\u2014"}
                    </td>
                    <td className="text-right py-2.5 pl-3">
                      <span
                        className="text-[10px] tracking-widest font-medium"
                        style={{ color: status.color }}
                      >
                        {status.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cost by type horizontal bars */}
      {data.byType.length > 0 && (
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
          <p
            className="text-xs text-[#5a5a72] tracking-widest uppercase mb-5"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Cost By Meeting Type
          </p>
          <ResponsiveContainer
            width="100%"
            height={Math.max(200, data.byType.length * 40)}
          >
            <BarChart
              data={data.byType}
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
                  const d = payload[0].payload as ByType;
                  return (
                    <div
                      className="border border-[#1e1e3a] bg-[#0f0f22] p-3"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      <p className="text-xs text-[#6a6a8a]">{d.label}</p>
                      <p className="text-sm text-[#34d399] font-semibold">
                        ${d.cost.toLocaleString()}
                      </p>
                      <p className="text-xs text-[#5a5a72]">
                        {d.count} meetings
                      </p>
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="cost"
                fill="#34d399"
                maxBarSize={28}
                opacity={0.85}
                radius={[0, 2, 2, 0]}
              >
                {data.byType.map((_, index) => (
                  <Cell key={index} fill="#34d399" />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Top organizers table */}
      {data.topOrganizers.length > 0 && (
        <div className="border border-[#1e1e3a] bg-[#0f0f22] p-6">
          <p
            className="text-xs text-[#5a5a72] tracking-widest uppercase mb-5"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Top Organizers
          </p>
          <div className="overflow-x-auto">
            <table
              className="w-full text-xs"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              <thead>
                <tr className="text-[#5a5a72] border-b border-[#1e1e3a]">
                  <th className="text-left py-2 pr-4">Name</th>
                  <th className="text-right py-2 px-3">Meetings Created</th>
                  <th className="text-right py-2 px-3">Avg Rating</th>
                  <th className="text-left py-2 pl-3">Best Meeting</th>
                </tr>
              </thead>
              <tbody>
                {data.topOrganizers.map((org) => (
                  <tr
                    key={org.email}
                    className="border-b border-[#1e1e3a]/50 text-[#e8e8f0]"
                  >
                    <td className="py-2.5 pr-4">{org.name}</td>
                    <td className="text-right py-2.5 px-3">
                      {org.meetingsCreated}
                    </td>
                    <td className="text-right py-2.5 px-3">
                      {org.avgRating != null ? (
                        <span
                          style={{
                            color:
                              org.avgRating >= 4
                                ? "#34d399"
                                : org.avgRating >= 3
                                  ? "#fbbf24"
                                  : "#f87171",
                          }}
                        >
                          {org.avgRating.toFixed(1)}
                        </span>
                      ) : (
                        "\u2014"
                      )}
                    </td>
                    <td className="py-2.5 pl-3 text-[#6a6a8a] truncate max-w-[200px]">
                      {org.bestMeeting || "\u2014"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function MetricBox({
  title,
  value,
  subtitle,
  accent,
}: {
  title: string;
  value: string;
  subtitle?: string;
  accent?: boolean;
}) {
  return (
    <div className="border border-[#1e1e3a] p-6 bg-[#0f0f22]">
      <p
        className="text-xs text-[#5a5a72] tracking-widest uppercase mb-3"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {title}
      </p>
      <p
        className={`text-3xl font-bold tracking-tight ${accent ? "text-[#34d399]" : "text-[#e8e8f0]"}`}
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {value}
      </p>
      {subtitle && (
        <p className="text-xs text-[#5a5a72] mt-1">{subtitle}</p>
      )}
    </div>
  );
}
