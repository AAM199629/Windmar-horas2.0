"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarClock, ArrowRight } from "lucide-react";
import Link from "next/link";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import type { CommissionStatus, CommissionType } from "@/types";

// ─── Types ────────────────────────────────────────────────────────────────────

interface UpcomingPayment {
  id: string;
  dealId: string;
  dealCode: string;
  customerName: string;
  type: CommissionType;
  amount: number;
  paidAmount: number;
  remainingAmount: number;
  status: CommissionStatus;
  paymentDate: string | null;
}

// ─── Type label map ───────────────────────────────────────────────────────────

const TYPE_LABELS: Record<CommissionType, string> = {
  solar:    "Solar",
  battery:  "Battery",
  roofing:  "Roofing",
  override: "Override",
  bonus:    "Bonus",
};

const TYPE_DOT_STYLES: Record<CommissionType, string> = {
  solar:    "bg-blue-500",
  battery:  "bg-[#E88B0C]",
  roofing:  "bg-green-500",
  override: "bg-purple-500",
  bonus:    "bg-[#F5A623]",
};

// ─── Fetch ────────────────────────────────────────────────────────────────────

async function fetchUpcoming(): Promise<UpcomingPayment[]> {
  const res = await fetch("/api/commissions/upcoming");
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? "Failed to fetch upcoming payments");
  }
  return res.json() as Promise<UpcomingPayment[]>;
}

// ─── UpcomingPayments ─────────────────────────────────────────────────────────

export function UpcomingPayments() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["commissions", "upcoming"],
    queryFn:  fetchUpcoming,
    staleTime: 60_000,
  });

  const displayed = data?.slice(0, 10) ?? [];
  const hasMore   = (data?.length ?? 0) > 10;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-[#e8ecf4] overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3.5 border-b border-[#e8ecf4]">
        <CalendarClock className="h-4 w-4 text-[#E88B0C]" />
        <h2 className="text-sm font-semibold text-[#0D1654]">Upcoming Payments</h2>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="divide-y divide-[#F4F6FB]">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <div className="w-2 h-2 rounded-full bg-[#F4F6FB] animate-pulse shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3.5 w-48 rounded bg-[#F4F6FB] animate-pulse" />
                <div className="h-3 w-28 rounded bg-[#F4F6FB] animate-pulse" />
              </div>
              <div className="h-4 w-20 rounded bg-[#F4F6FB] animate-pulse" />
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="px-4 py-6 text-center text-sm text-red-600">
          Unable to load upcoming payments.
        </div>
      )}

      {/* Empty */}
      {!isLoading && !isError && displayed.length === 0 && (
        <div className="px-4 py-10 text-center">
          <p className="text-sm text-[#5A6070]/70">No upcoming payments</p>
          <p className="text-xs text-[#5A6070]/50 mt-1">
            All commissions are paid or there are no pending records.
          </p>
        </div>
      )}

      {/* List */}
      {!isLoading && !isError && displayed.length > 0 && (
        <div className="divide-y divide-[#F4F6FB]">
          {displayed.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 px-4 py-3 hover:bg-[#F4F6FB]/60 transition-colors"
            >
              {/* Type dot */}
              <span
                className={cn(
                  "w-2 h-2 rounded-full shrink-0 mt-0.5",
                  TYPE_DOT_STYLES[item.type]
                )}
              />

              {/* Deal info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <Link
                    href={`/sales/deals/${item.dealId}`}
                    className="font-mono text-xs font-semibold text-[#E88B0C] hover:underline shrink-0"
                    prefetch={false}
                  >
                    {item.dealCode}
                  </Link>
                  <span className="text-xs text-[#5A6070] truncate">{item.customerName}</span>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[10px] font-medium text-[#5A6070]/70">
                    {TYPE_LABELS[item.type]}
                  </span>
                  <span className="text-[10px] text-[#5A6070]/40">·</span>
                  <span className="text-[10px] text-[#5A6070]/60">
                    {item.paymentDate ? formatDate(item.paymentDate) : "TBD"}
                  </span>
                </div>
              </div>

              {/* Remaining amount */}
              <span className="text-sm font-bold text-[#EF4444] shrink-0 tabular-nums">
                {formatCurrency(item.remainingAmount)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* View all link */}
      {hasMore && (
        <div className="px-4 py-3 border-t border-[#F4F6FB]">
          <Link
            href="/commissions"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#5A6070] hover:text-[#0D1654] transition-colors"
            prefetch={false}
          >
            View all pending commissions
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      )}
    </div>
  );
}
