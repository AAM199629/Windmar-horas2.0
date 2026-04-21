"use client";

import { useQuery } from "@tanstack/react-query";
import { DollarSign, TrendingDown } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

interface CommissionSummary {
  totalEarned: number;
  totalPaid: number;
  totalEstimated: number;
  totalChargebacks: number;
  netCommission: number;
  dealCount: number;
}

// ─── Fetch ────────────────────────────────────────────────────────────────────

async function fetchSummary(): Promise<CommissionSummary> {
  const res = await fetch("/api/commissions/summary");
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? "Failed to fetch summary");
  }
  return res.json() as Promise<CommissionSummary>;
}

// ─── Skeleton card ────────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-[#e8ecf4] p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <div className="h-3 w-24 rounded bg-[#F4F6FB] animate-pulse" />
        <div className="w-8 h-8 rounded-lg bg-[#F4F6FB] animate-pulse" />
      </div>
      <div>
        <div className="h-8 w-32 rounded bg-[#F4F6FB] animate-pulse" />
        <div className="h-3 w-16 rounded bg-[#F4F6FB] animate-pulse mt-2" />
      </div>
    </div>
  );
}

// ─── Summary card ─────────────────────────────────────────────────────────────

interface SummaryCardProps {
  label: string;
  value: string;
  subValue: string;
  iconBgClass: string;
  iconColorClass: string;
  valueColorClass?: string;
  icon: React.ReactNode;
}

function SummaryCard({
  label,
  value,
  subValue,
  iconBgClass,
  iconColorClass,
  valueColorClass,
  icon,
}: SummaryCardProps) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-[#e8ecf4] p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <span className="text-xs font-semibold text-[#5A6070]/70 uppercase tracking-wider leading-tight">
          {label}
        </span>
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", iconBgClass, iconColorClass)}>
          {icon}
        </div>
      </div>
      <div>
        <p className={cn("text-3xl font-bold leading-none tracking-tight", valueColorClass ?? "text-[#0D1654]")}>
          {value}
        </p>
        <p className="text-sm font-medium mt-1.5 text-[#5A6070]/70">{subValue}</p>
      </div>
    </div>
  );
}

// ─── CommissionsSummary ───────────────────────────────────────────────────────

export function CommissionsSummary() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["commissions", "summary"],
    queryFn: fetchSummary,
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <div className="h-10 rounded-lg bg-[#F4F6FB] animate-pulse" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex items-center gap-3 px-4 py-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-700">
        <span className="font-semibold">Error:</span> Unable to load commission summary.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          label="Total Earned"
          value={formatCurrency(data.totalEarned)}
          subValue={`${data.dealCount} deal${data.dealCount !== 1 ? "s" : ""}`}
          iconBgClass="bg-emerald-50"
          iconColorClass="text-emerald-500"
          valueColorClass="text-[#22C55E]"
          icon={<DollarSign className="h-4 w-4" />}
        />
        <SummaryCard
          label="Total Paid"
          value={formatCurrency(data.totalPaid)}
          subValue="Disbursed"
          iconBgClass="bg-blue-50"
          iconColorClass="text-blue-500"
          icon={<DollarSign className="h-4 w-4" />}
        />
        <SummaryCard
          label="Pending"
          value={formatCurrency(data.totalEstimated)}
          subValue="Estimated / Partial"
          iconBgClass="bg-[#E88B0C]/15"
          iconColorClass="text-[#E88B0C]"
          icon={<DollarSign className="h-4 w-4" />}
        />
        <SummaryCard
          label="Chargebacks"
          value={formatCurrency(data.totalChargebacks)}
          subValue="Recovered / Reversed"
          iconBgClass="bg-red-50"
          iconColorClass="text-red-500"
          valueColorClass="text-[#EF4444]"
          icon={<TrendingDown className="h-4 w-4" />}
        />
      </div>

      {/* Net commission stat line */}
      <div className="flex items-center gap-3 px-4 py-3 bg-white border border-[#e8ecf4] rounded-lg shadow-sm">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#5A6070]/70">
          Net Commission
        </span>
        <span
          className={cn(
            "text-lg font-bold tracking-tight",
            data.netCommission >= 0 ? "text-[#22C55E]" : "text-[#EF4444]"
          )}
        >
          {formatCurrency(data.netCommission)}
        </span>
        <span className="text-xs text-[#5A6070]/60 ml-1">
          (earned minus chargebacks)
        </span>
      </div>
    </div>
  );
}
