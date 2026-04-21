"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import type { LeadStatus } from "@/types";

// ─── Types ────────────────────────────────────────────────────────────────────

interface LeadsStats {
  byStatus: Record<LeadStatus, number>;
  total: number;
  conversionRate: number;
  appointmentsToday: number;
}

// ─── Fetch ────────────────────────────────────────────────────────────────────

async function fetchLeadsStats(): Promise<LeadsStats> {
  const res = await fetch("/api/leads/stats");
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? "Failed to fetch lead stats");
  }
  return res.json() as Promise<LeadsStats>;
}

// ─── Ordered status list ──────────────────────────────────────────────────────

const STATUS_ORDER: LeadStatus[] = [
  "new",
  "appointment_set",
  "sat_down",
  "proposal",
  "sold",
  "credit_fail",
  "dq_lost",
];

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonBar() {
  return (
    <div className="flex flex-wrap items-center gap-2 px-4 py-3 bg-white rounded-lg border border-[#e8ecf4] shadow-sm animate-pulse">
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className="h-5 w-20 rounded-full bg-[#F4F6FB]" />
      ))}
      <div className="ml-auto flex items-center gap-4">
        <div className="h-5 w-24 rounded bg-[#F4F6FB]" />
        <div className="h-5 w-28 rounded bg-[#F4F6FB]" />
      </div>
    </div>
  );
}

// ─── LeadsStats ───────────────────────────────────────────────────────────────

export function LeadsStats() {
  const { data, isLoading, isError } = useQuery<LeadsStats>({
    queryKey: ["leads", "stats"],
    queryFn: fetchLeadsStats,
    staleTime: 60_000,
  });

  if (isLoading) return <SkeletonBar />;

  if (isError || !data) {
    return (
      <div className="flex items-center gap-3 px-4 py-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-700">
        <span className="font-semibold">Error:</span> Unable to load lead stats.
      </div>
    );
  }

  // Conversion rate display
  const pct = Math.round(data.conversionRate * 100);
  const conversionColorClass =
    pct > 30
      ? "text-[#22C55E]"
      : pct >= 15
        ? "text-[#E88B0C]"
        : "text-[#EF4444]";

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 bg-white rounded-lg border border-[#e8ecf4] shadow-sm">
      {/* Status pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {STATUS_ORDER.map((status) => {
          const count = data.byStatus[status] ?? 0;
          return (
            <span
              key={status}
              className="inline-flex items-center gap-1 text-[10px]"
            >
              <StatusBadge status={status} size="sm" />
              <span className="font-semibold text-[#0D1654]">{count}</span>
            </span>
          );
        })}
      </div>

      {/* Divider */}
      <span className="hidden sm:block h-4 w-px bg-[#e8ecf4] mx-1" />

      {/* Conversion rate */}
      <div className="flex items-center gap-1 ml-auto sm:ml-0">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5A6070]/70">
          Conv.
        </span>
        <span className={cn("text-sm font-bold", conversionColorClass)}>
          {pct}%
        </span>
      </div>

      {/* Appointments today */}
      <div className="flex items-center gap-1.5">
        <CalendarDays className="h-3.5 w-3.5 text-[#5A6070]/70 shrink-0" />
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5A6070]/70">
          Appts Today
        </span>
        <span className="text-sm font-bold text-[#0D1654]">
          {data.appointmentsToday}
        </span>
      </div>
    </div>
  );
}
