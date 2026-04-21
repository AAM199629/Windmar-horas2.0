/**
 * GET /api/leads/stats
 *
 * Returns lead counts aggregated by status for a given period.
 *
 * Query params:
 *   consultantId — filter by consultant_id UUID (optional)
 *   period       — "this_month" | "last_month" | "3m" | "6m" | "ytd" | "all_time"
 *                  filters by created_at (default "this_month")
 *
 * Response:
 *   byStatus          — count per LeadStatus
 *   total             — total leads in period
 *   conversionRate    — sold / (total - dq_lost - credit_fail), decimal 0–1
 *   appointmentsToday — leads with appointment_date on today (UTC date)
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import type { LeadStatus } from "@/types";

// ─── Constants ────────────────────────────────────────────────────────────────

const LEAD_STATUSES = [
  "new",
  "appointment_set",
  "sat_down",
  "proposal",
  "credit_fail",
  "sold",
  "dq_lost",
] as const;

const PERIOD_VALUES = [
  "this_month",
  "last_month",
  "3m",
  "6m",
  "ytd",
  "all_time",
] as const;

// ─── Zod schema ───────────────────────────────────────────────────────────────

const QuerySchema = z.object({
  consultantId: z.string().uuid().optional(),
  period:       z.enum(PERIOD_VALUES).default("this_month"),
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

interface LeadStatsResponse {
  byStatus:          Record<LeadStatus, number>;
  total:             number;
  conversionRate:    number;
  appointmentsToday: number;
}

// ─── DB row type ──────────────────────────────────────────────────────────────

interface LeadStatusRow {
  status:           string;
  appointment_date: string | null;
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

  const { consultantId, period } = parsed.data;

  const supabase = await createServiceClient();

  let query = supabase
    .from("leads")
    .select("status, appointment_date");

  if (consultantId) {
    query = query.eq("consultant_id", consultantId);
  }

  const dateRange = resolvePeriodRange(period);
  if (dateRange) {
    query = query
      .gte("created_at", dateRange.startDate.toISOString())
      .lte("created_at", dateRange.endDate.toISOString());
  }

  const { data: rows, error: queryError } = await query;

  if (queryError) {
    console.error("[leads/stats] query error:", queryError);
    return NextResponse.json(
      { error: "Failed to fetch lead stats", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  const data = (rows ?? []) as LeadStatusRow[];

  // ── Aggregate in JS ────────────────────────────────────────────────────────

  const byStatus: Record<LeadStatus, number> = {
    new:             0,
    appointment_set: 0,
    sat_down:        0,
    proposal:        0,
    credit_fail:     0,
    sold:            0,
    dq_lost:         0,
  };

  // Today's UTC date range for appointmentsToday
  const now           = new Date();
  const todayStart    = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const todayEnd      = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - 1);
  let appointmentsToday = 0;

  for (const row of data) {
    const s = row.status as LeadStatus;
    if (s in byStatus) {
      byStatus[s] += 1;
    }

    if (row.appointment_date) {
      const apptMs = new Date(row.appointment_date).getTime();
      if (apptMs >= todayStart.getTime() && apptMs <= todayEnd.getTime()) {
        appointmentsToday += 1;
      }
    }
  }

  const total              = data.length;
  const qualified          = total - byStatus.dq_lost - byStatus.credit_fail;
  const conversionRate     = qualified > 0 ? byStatus.sold / qualified : 0;

  const response: LeadStatsResponse = {
    byStatus,
    total,
    conversionRate: Math.round(conversionRate * 10000) / 10000, // 4 decimal places
    appointmentsToday,
  };

  return NextResponse.json(response);
}
