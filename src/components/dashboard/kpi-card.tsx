import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

// ─── KPICard ──────────────────────────────────────────────────────────────────

interface KPICardProps {
  label: string;
  value: string | number;
  subValue?: string;
  icon?: LucideIcon;
  /** Positive = up, negative = down, 0 = neutral. Shown as % */
  trend?: number;
  className?: string;
  accentColor?: "amber" | "green" | "blue" | "red";
}

export function KPICard({
  label,
  value,
  subValue,
  icon: Icon,
  trend,
  className,
  accentColor = "amber",
}: KPICardProps) {
  const accentMap = {
    amber: "text-[#E88B0C]",
    green: "text-emerald-500",
    blue:  "text-blue-500",
    red:   "text-red-500",
  };

  const iconBgMap = {
    amber: "bg-[#E88B0C]/15 text-[#E88B0C]",
    green: "bg-emerald-50 text-emerald-500",
    blue:  "bg-blue-50 text-blue-500",
    red:   "bg-red-50 text-red-500",
  };

  const hasTrend = typeof trend === "number";
  const trendUp = hasTrend && trend > 0;
  const trendDown = hasTrend && trend < 0;

  return (
    <div
      className={cn(
        "bg-white rounded-lg shadow-sm border border-[#e8ecf4] p-5 flex flex-col gap-3",
        className
      )}
    >
      {/* Header row: label + icon */}
      <div className="flex items-start justify-between">
        <span className="text-xs font-semibold text-[#5A6070]/70 uppercase tracking-wider leading-tight">
          {label}
        </span>
        {Icon && (
          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", iconBgMap[accentColor])}>
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>

      {/* Value */}
      <div>
        <p className="text-3xl font-bold text-[#0D1654] leading-none tracking-tight">
          {value}
        </p>
        {subValue && (
          <p className={cn("text-sm font-medium mt-1.5", accentMap[accentColor])}>
            {subValue}
          </p>
        )}
      </div>

      {/* Trend */}
      {hasTrend && (
        <div className="flex items-center gap-1">
          {trendUp ? (
            <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
          ) : trendDown ? (
            <TrendingDown className="h-3.5 w-3.5 text-red-500" />
          ) : (
            <Minus className="h-3.5 w-3.5 text-[#5A6070]/70" />
          )}
          <span
            className={cn(
              "text-xs font-medium",
              trendUp ? "text-emerald-600" : trendDown ? "text-red-600" : "text-[#5A6070]/70"
            )}
          >
            {trendUp ? "+" : ""}
            {trend.toFixed(1)}% vs last month
          </span>
        </div>
      )}
    </div>
  );
}
