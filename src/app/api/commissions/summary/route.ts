/**
 * GET /api/commissions/summary
 *
 * Returns aggregated commission totals for a user or all users.
 *
 * Query params:
 *   userId — filter to a specific user UUID (optional; omit for all users)
 *   period — "this_month" | "last_month" | "3m" | "6m" | "ytd" | "all_time"
 *            filters by created_at (default "this_month")
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";

// ─── Zod schema ───────────────────────────────────────────────────────────────

const PERIOD_VALUES = ["this_month", "last_month", "3m", "6m", "ytd", "all_time"] as const;

const QuerySchema = z.object({
  userId: z.string().uuid().optional(),
  period: z.enum(PERIOD_VALUES).default("this_month"),
});

// ─── Date range helper ────────────────────────────────────────────────────────

function resolvePeriodRange(period: (typeof PERIOD_VALUES)[number]): {
  startDate: Date;
  endDate: Date;
} | null {
  const now = new Date();

  switch (period) {
    case "this_month": {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      const end   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1);
      return { startDate: start, endDate: end };
    }
    case "last_month": {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
      const end   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) - 1);
      return { startDate: start, endDate: end };
    }
    case "3m": {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 1));
      const end   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1);
      return { startDate: start, endDate: end };
    }
    case "6m": {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
      const end   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1);
      return { startDate: start, endDate: end };
    }
    case "ytd": {
      const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
      return { startDate: start, endDate: now };
    }
    case "all_time":
    default:
      return null;
  }
}

// ─── Response shape ───────────────────────────────────────────────────────────

interface CommissionSummary {
  totalEarned:      number;
  totalPaid:        number;
  totalEstimated:   number;
  totalChargebacks: number;
  netCommission:    number;
  dealCount:        number;
}

// ─── DB row type returned by Supabase select ──────────────────────────────────

interface CommissionSummaryRow {
  amount:           number;
  status:           string;
  paid_amount:      number;
  chargeback_amount: number;
  deal_id:          string;
}

// ─── GET handler ──────────────────────────────────────────────────────────────

export async function GET(request: NextRequest): Promise<NextResponse> {
  const searchParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = QuerySchema.safeParse(searchParams);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:   "Invalid query parameters",
        code:    "INVALID_PARAMS",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { userId, period } = parsed.data;

  const supabase = await createServiceClient();

  let query = supabase
    .from("commissions")
    .select("amount, status, paid_amount, chargeback_amount, deal_id");

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const dateRange = resolvePeriodRange(period);
  if (dateRange) {
    query = query
      .gte("created_at", dateRange.startDate.toISOString())
      .lte("created_at", dateRange.endDate.toISOString());
  }

  const { data: rows, error: queryError } = await query;

  if (queryError) {
    console.error("[commissions/summary] query error:", queryError);
    return NextResponse.json(
      { error: "Failed to fetch commission summary", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  const data = (rows ?? []) as CommissionSummaryRow[];

  // Compute aggregates in JS — avoids complex Supabase RPC for simple totals
  let totalEarned      = 0;
  let totalPaid        = 0;
  let totalEstimated   = 0;
  let totalChargebacks = 0;
  const uniqueDealIds  = new Set<string>();

  for (const row of data) {
    const amount           = Number(row.amount);
    const paidAmount       = Number(row.paid_amount);
    const chargebackAmount = Number(row.chargeback_amount);

    // totalEarned: SUM of amount WHERE status IN ('estimated', 'partial', 'paid')
    if (row.status === "estimated" || row.status === "partial" || row.status === "paid") {
      totalEarned += amount;
    }

    totalPaid        += paidAmount;
    totalChargebacks += chargebackAmount;

    if (row.status === "estimated") {
      totalEstimated += amount;
    }

    if (row.deal_id) {
      uniqueDealIds.add(row.deal_id);
    }
  }

  const netCommission = totalPaid - totalChargebacks;

  const summary: CommissionSummary = {
    totalEarned:      Math.round(totalEarned * 100) / 100,
    totalPaid:        Math.round(totalPaid * 100) / 100,
    totalEstimated:   Math.round(totalEstimated * 100) / 100,
    totalChargebacks: Math.round(totalChargebacks * 100) / 100,
    netCommission:    Math.round(netCommission * 100) / 100,
    dealCount:        uniqueDealIds.size,
  };

  return NextResponse.json(summary);
}
