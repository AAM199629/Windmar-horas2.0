"use client";

import { Hash, Zap, DollarSign, TrendingUp, BarChart2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LeaderboardMetric } from "@/types";

// ─── Tab definitions ──────────────────────────────────────────────────────────

const TABS: {
  value: LeaderboardMetric;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: "deals",             label: "Deals",      icon: Hash },
  { value: "kw",                label: "kW Sold",    icon: Zap },
  { value: "revenue",           label: "Revenue",    icon: DollarSign },
  { value: "commission",        label: "Commission", icon: TrendingUp },
  { value: "avg_dollar_per_watt", label: "Avg $/W",  icon: BarChart2 },
];

// ─── MetricTabs ───────────────────────────────────────────────────────────────

interface MetricTabsProps {
  value: LeaderboardMetric;
  onChange: (metric: LeaderboardMetric) => void;
  className?: string;
}

export function MetricTabs({ value, onChange, className }: MetricTabsProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-1 p-1 bg-stone-100 rounded-xl",
        className
      )}
    >
      {TABS.map(({ value: metric, label, icon: Icon }) => {
        const isActive = value === metric;
        return (
          <button
            key={metric}
            onClick={() => onChange(metric)}
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-200",
              isActive
                ? "bg-amber-500 text-white shadow-sm shadow-amber-500/30"
                : "text-stone-500 hover:text-stone-800 hover:bg-stone-200"
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
