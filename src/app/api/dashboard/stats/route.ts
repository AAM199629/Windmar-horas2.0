/**
 * GET /api/dashboard/stats
 *
 * Returns KPI stats for the Dashboard home page.
 * All deal-count fields are scoped to the current calendar month (by closed_date).
 * Pipeline value and stuck/permit counts include ALL active non-cancelled deals.
 */

import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

// ─── Response shape ───────────────────────────────────────────────────────────

interface DashboardStats {
  totalDeals: number;
  myDeals: number;
  mentoredDeals: number;
  wonDeals: number;
  firstLineDeals: number;
  secondLineDeals: number;
  estimatedCommissions: number;
  pipelineValue: number;
  permitApprovedCount: number;
  stuckDealsCount: number;
}

// ─── DB row types (matches Prisma-generated columns) ─────────────────────────

interface MonthDealRow {
  id: string;
  sales_assist_id: string | null;
  stage: string;
}

interface CommissionRow {
  line_level: string;
  status: string;
  amount: string; // Decimal columns come back as strings from Supabase
}

interface ActiveDealRow {
  id: string;
  epc_value: string | null;
  permit_status: string | null;
  stage_changed_at: string | null;
}

// ─── GET handler ──────────────────────────────────────────────────────────────

export async function GET(): Promise<NextResponse> {
  const supabase = await createServiceClient();

  // Current month bounds in UTC
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const monthEnd   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1);

  // Stuck deals threshold: stage_changed_at older than 21 days ago
  const stuckThreshold = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() - 21,
  ));

  // ── 1. This-month non-cancelled deals ──────────────────────────────────────
  const { data: monthDealsRaw, error: monthDealsError } = await supabase
    .from("deals")
    .select("id, sales_assist_id, stage")
    .eq("is_cancelled", false)
    .gte("closed_date", monthStart.toISOString())
    .lte("closed_date", monthEnd.toISOString());

  if (monthDealsError) {
    console.error("[dashboard/stats] monthDeals error:", monthDealsError);
    return NextResponse.json(
      { error: "Failed to fetch deal stats", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  const deals = (monthDealsRaw ?? []) as MonthDealRow[];
  const totalDeals    = deals.length;
  const mentoredDeals = deals.filter((d) => d.sales_assist_id !== null).length;
  const wonDeals      = deals.filter((d) => d.stage === "pto_approved").length;

  // ── 2. Commission line-level counts (all time, not month-scoped) ───────────
  const { data: commissionRaw, error: commissionError } = await supabase
    .from("commissions")
    .select("line_level, status, amount");

  if (commissionError) {
    console.error("[dashboard/stats] commissions error:", commissionError);
    return NextResponse.json(
      { error: "Failed to fetch commission stats", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  const commissions = (commissionRaw ?? []) as CommissionRow[];
  const firstLineDeals  = commissions.filter((c) => c.line_level === "direct").length;
  const secondLineDeals = commissions.filter((c) => c.line_level === "override").length;
  const estimatedCommissions = commissions
    .filter((c) => c.status === "estimated")
    .reduce((sum, c) => sum + Number(c.amount), 0);

  // ── 3. All active non-cancelled deals (for pipeline + permit + stuck) ──────
  const { data: allActiveRaw, error: allActiveError } = await supabase
    .from("deals")
    .select("id, epc_value, permit_status, stage_changed_at")
    .eq("is_cancelled", false);

  if (allActiveError) {
    console.error("[dashboard/stats] allActiveDeals error:", allActiveError);
    return NextResponse.json(
      { error: "Failed to fetch pipeline stats", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  const activeDeals = (allActiveRaw ?? []) as ActiveDealRow[];

  const pipelineValue = activeDeals.reduce(
    (sum, d) => sum + Number(d.epc_value ?? 0),
    0
  );

  const permitApprovedCount = activeDeals.filter(
    (d) => d.permit_status === "approved"
  ).length;

  const stuckDealsCount = activeDeals.filter((d) => {
    if (!d.stage_changed_at) return false;
    return new Date(d.stage_changed_at) < stuckThreshold;
  }).length;

  // ── 4. Build response ──────────────────────────────────────────────────────
  const stats: DashboardStats = {
    totalDeals,
    myDeals: totalDeals, // no auth yet — return all
    mentoredDeals,
    wonDeals,
    firstLineDeals,
    secondLineDeals,
    estimatedCommissions: Math.round(estimatedCommissions * 100) / 100,
    pipelineValue:        Math.round(pipelineValue * 100) / 100,
    permitApprovedCount,
    stuckDealsCount,
  };

  return NextResponse.json(stats);
}
