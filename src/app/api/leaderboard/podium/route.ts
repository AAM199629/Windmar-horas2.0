/**
 * GET /api/leaderboard/podium
 *
 * Returns the top-3 ranked entries for the podium display component.
 * Accepts the same query params as GET /api/leaderboard and delegates to that
 * logic, then slices the result to the top 3.
 *
 * Query params: (same as /api/leaderboard)
 *   period, month, year, startDate, endDate, source, view, metric
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { calcSolarCommission, deriveInitials } from "@/lib/commission";
import type {
  LeaderboardRanking,
  LeaderboardResponse,
  LeaderboardSummary,
} from "@/types";

// ─── Zod schema (same as main route) ─────────────────────────────────────────

const QuerySchema = z.object({
  period: z
    .enum(["this_month", "last_month", "3m", "6m", "ytd", "all_time", "custom"])
    .optional(),
  month:     z.coerce.number().int().min(1).max(12).optional(),
  year:      z.coerce.number().int().min(2020).max(2100).optional(),
  startDate: z.string().optional(),
  endDate:   z.string().optional(),
  source:    z.string().optional(),
  view:      z.enum(["individual", "team"]).default("individual"),
  metric:    z
    .enum(["deals", "kw", "revenue", "commission", "avg_dollar_per_watt"])
    .default("deals"),
});

// ─── Date range resolver (same logic as main route) ──────────────────────────

function resolveRange(params: z.infer<typeof QuerySchema>): {
  startDate: Date;
  endDate:   Date;
  label:     string;
} {
  const now   = new Date();
  const year  = params.year  ?? now.getFullYear();
  const month = params.month ?? now.getMonth() + 1;

  if (params.period) {
    switch (params.period) {
      case "this_month": {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
        return { startDate: start, endDate: end, label: fmtLabel(start) };
      }
      case "last_month": {
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const end   = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        return { startDate: start, endDate: end, label: fmtLabel(start) };
      }
      case "3m": {
        const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
        return {
          startDate: start,
          endDate:   new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59),
          label:     "Last 3 Months",
        };
      }
      case "6m": {
        const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
        return {
          startDate: start,
          endDate:   new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59),
          label:     "Last 6 Months",
        };
      }
      case "ytd": {
        const start = new Date(now.getFullYear(), 0, 1);
        return {
          startDate: start,
          endDate:   now,
          label:     `YTD ${now.getFullYear()}`,
        };
      }
      case "all_time": {
        return {
          startDate: new Date("2000-01-01"),
          endDate:   new Date("2099-12-31"),
          label:     "All Time",
        };
      }
      case "custom": {
        if (!params.startDate || !params.endDate) {
          throw new Error("startDate and endDate are required for custom period");
        }
        const start = new Date(params.startDate);
        const end   = new Date(params.endDate);
        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
          throw new Error("Invalid startDate or endDate");
        }
        return { startDate: start, endDate: end, label: "Custom Range" };
      }
    }
  }

  const start = new Date(year, month - 1, 1);
  const end   = new Date(year, month, 0, 23, 59, 59);
  return { startDate: start, endDate: end, label: fmtLabel(start) };
}

function fmtLabel(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

// ─── Shared types ─────────────────────────────────────────────────────────────

interface LeaderboardRow {
  consultant_id:   string;
  rep_name:        string;
  avatar_url:      string | null;
  team_id:         string | null;
  month:           string;
  source:          string | null;
  net_deals:       number;
  cancelled_deals: number;
  gross_deals:     number;
  total_kw:        number;
  total_revenue:   number;
  avg_dollar_per_watt: number;
}

function aggregateRows(rows: LeaderboardRow[]): Map<string, {
  consultantId:   string;
  name:           string;
  avatarUrl:      string | null;
  teamId:         string | null;
  netDeals:       number;
  cancelledDeals: number;
  grossDeals:     number;
  totalKw:        number;
  totalRevenue:   number;
}> {
  const map = new Map<string, ReturnType<typeof aggregateRows> extends Map<string, infer V> ? V : never>();

  for (const row of rows) {
    const existing = map.get(row.consultant_id);
    if (existing) {
      existing.netDeals       += row.net_deals;
      existing.cancelledDeals += row.cancelled_deals;
      existing.grossDeals     += row.gross_deals;
      existing.totalKw        += Number(row.total_kw);
      existing.totalRevenue   += Number(row.total_revenue);
    } else {
      map.set(row.consultant_id, {
        consultantId:   row.consultant_id,
        name:           row.rep_name,
        avatarUrl:      row.avatar_url,
        teamId:         row.team_id,
        netDeals:       row.net_deals,
        cancelledDeals: row.cancelled_deals,
        grossDeals:     row.gross_deals,
        totalKw:        Number(row.total_kw),
        totalRevenue:   Number(row.total_revenue),
      });
    }
  }
  return map;
}

function sortRankings(
  rankings: LeaderboardRanking[],
  metric:   z.infer<typeof QuerySchema>["metric"]
): LeaderboardRanking[] {
  return [...rankings].sort((a, b) => {
    switch (metric) {
      case "kw":                   return b.kw - a.kw;
      case "revenue":              return b.revenue - a.revenue;
      case "commission":           return b.estimatedCommission - a.estimatedCommission;
      case "avg_dollar_per_watt":  return b.dollarPerWatt - a.dollarPerWatt;
      case "deals":
      default:
        if (b.deals !== a.deals) return b.deals - a.deals;
        return b.revenue - a.revenue;
    }
  });
}

// ─── GET handler ──────────────────────────────────────────────────────────────

export async function GET(request: NextRequest): Promise<NextResponse> {
  const searchParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = QuerySchema.safeParse(searchParams);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", code: "INVALID_PARAMS", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const params = parsed.data;

  let startDate:   Date;
  let endDate:     Date;
  let periodLabel: string;

  try {
    const range = resolveRange(params);
    startDate   = range.startDate;
    endDate     = range.endDate;
    periodLabel = range.label;
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Invalid date range";
    return NextResponse.json(
      { error: msg, code: "INVALID_DATE_RANGE" },
      { status: 400 }
    );
  }

  const supabase = await createServiceClient();

  let query = supabase
    .from("leaderboard_stats")
    .select("consultant_id, rep_name, avatar_url, team_id, month, source, net_deals, cancelled_deals, gross_deals, total_kw, total_revenue, avg_dollar_per_watt")
    .gte("month", startDate.toISOString())
    .lte("month", endDate.toISOString());

  if (params.source) {
    query = query.eq("source", params.source);
  }

  const { data: rows, error: queryError } = await query;

  if (queryError) {
    console.error("[leaderboard/podium] query error:", queryError);
    return NextResponse.json(
      { error: "Failed to fetch podium data", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  if (!rows || rows.length === 0) {
    const emptyResponse: LeaderboardResponse = {
      period:  periodLabel,
      summary: {
        totalDeals:      0,
        netDeals:        0,
        cancelledDeals:  0,
        totalKw:         0,
        totalRevenue:    0,
        totalCommission: 0,
        avgRevenue:      0,
      },
      rankings: [],
    };
    return NextResponse.json(emptyResponse);
  }

  // Aggregate by consultant
  const repMap = aggregateRows(rows as LeaderboardRow[]);

  // Fetch battery counts for commission accuracy
  const consultantIds = Array.from(repMap.keys());
  const { data: batteryData } = await supabase
    .from("deals")
    .select("consultant_id, battery_count")
    .in("consultant_id", consultantIds)
    .eq("is_cancelled", false)
    .gte("closed_date", startDate.toISOString())
    .lte("closed_date", endDate.toISOString());

  const batteryMap = new Map<string, number>();
  if (batteryData) {
    for (const row of batteryData as { consultant_id: string; battery_count: number | null }[]) {
      const prev = batteryMap.get(row.consultant_id) ?? 0;
      batteryMap.set(row.consultant_id, prev + (row.battery_count ?? 0));
    }
  }

  // Build all rankings, sort, take top 3
  const allRankings: LeaderboardRanking[] = Array.from(repMap.values()).map((rep) => {
    const batteries           = batteryMap.get(rep.consultantId) ?? 0;
    const estimatedCommission = calcSolarCommission(rep.totalKw, batteries);
    const dollarPerWatt       = rep.totalKw > 0
      ? rep.totalRevenue / (rep.totalKw * 1000)
      : 0;

    return {
      rank:               0,
      userId:             rep.consultantId,
      name:               rep.name,
      avatarUrl:          rep.avatarUrl,
      initials:           deriveInitials(rep.name),
      teamId:             rep.teamId,
      teamName:           null,
      deals:              rep.netDeals,
      netDeals:           rep.netDeals,
      cancelledDeals:     rep.cancelledDeals,
      kw:                 Math.round(rep.totalKw * 100) / 100,
      revenue:            Math.round(rep.totalRevenue * 100) / 100,
      estimatedCommission: Math.round(estimatedCommission * 100) / 100,
      dollarPerWatt:      Math.round(dollarPerWatt * 10000) / 10000,
    };
  });

  const sorted   = sortRankings(allRankings, params.metric);
  const top3     = sorted.slice(0, 3).map((r, i) => ({ ...r, rank: i + 1 }));

  // Summary reflects full dataset (not just top 3)
  const ranked   = sorted.map((r, i) => ({ ...r, rank: i + 1 }));

  const totalNetDeals       = ranked.reduce((s, r) => s + r.netDeals, 0);
  const totalCancelledDeals = ranked.reduce((s, r) => s + r.cancelledDeals, 0);
  const totalKw             = ranked.reduce((s, r) => s + r.kw, 0);
  const totalRevenue        = ranked.reduce((s, r) => s + r.revenue, 0);
  const totalCommission     = ranked.reduce((s, r) => s + r.estimatedCommission, 0);

  const summary: LeaderboardSummary = {
    totalDeals:      totalNetDeals + totalCancelledDeals,
    netDeals:        totalNetDeals,
    cancelledDeals:  totalCancelledDeals,
    totalKw:         Math.round(totalKw * 100) / 100,
    totalRevenue:    Math.round(totalRevenue * 100) / 100,
    totalCommission: Math.round(totalCommission * 100) / 100,
    avgRevenue:      ranked.length > 0
      ? Math.round((totalRevenue / ranked.length) * 100) / 100
      : 0,
  };

  const response: LeaderboardResponse = {
    period:   periodLabel,
    summary,
    rankings: top3,
  };

  return NextResponse.json(response);
}
