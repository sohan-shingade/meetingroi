import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  accent?: boolean;
  className?: string;
}

export function MetricCard({ title, value, subtitle, icon: Icon, accent, className }: MetricCardProps) {
  return (
    <div className={cn("border border-[#1e1e3a] p-6 bg-[#0f0f22]", className)}>
      <div className="flex items-start justify-between">
        <div>
          <p
            className="text-xs text-[#5a5a72] tracking-widest uppercase mb-3"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {title}
          </p>
          <p
            className={cn(
              "text-3xl font-bold tracking-tight",
              accent ? "text-[#34d399]" : "text-[#e8e8f0]"
            )}
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-[#5a5a72] mt-1">{subtitle}</p>
          )}
        </div>
        <Icon className="h-4 w-4 text-[#2a2a45]" />
      </div>
    </div>
  );
}
