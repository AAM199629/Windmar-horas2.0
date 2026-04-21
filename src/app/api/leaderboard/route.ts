/**
 * GET /api/leaderboard
 *
 * Returns ranked leaderboard data from the `leaderboard_stats` materialized view.
 *
 * Query params:
 *   period      — "this_month" | "last_month" | "3m" | "6m" | "ytd" | "all_time" | "custom"
 *   month       — 1-12 (used when period is absent; defaults to current month)
 *   year        — YYYY  (used when period is absent; defaults to current year)
 *   startDate   — ISO date string (required when period = "custom")
 *   endDate     — ISO date string (required when period = "custom")
 *   source      — filter by deal source (optional)
 *   view        — "individual" | "team"  (default: "individual")
 *   metric      — "deals" | "kw" | "revenue" | "commission" | "avg_dollar_per_watt"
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

// ─── Zod schema ───────────────────────────────────────────────────────────────

const QuerySchema = z.object({
  period: z
    .enum(["this_month", "last_month", "3m", "6m", "ytd", "all_time", "custom"])
    .optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year:  z.coerce.number().int().min(2020).max(2100).optional(),
  startDate: z.string().optional(),
  endDate:   z.string().optional(),
  source:    z.string().optional(),
  view:      z.enum(["individual", "team"]).default("individual"),
  metric:    z
    .enum(["deals", "kw", "revenue", "commission", "avg_dollar_per_watt"])
    .default("deals"),
});

// ─── Date range helpers ───────────────────────────────────────────────────────

function resolveRange(params: z.infer<typeof QuerySchema>): {
  startDate: Date;
  endDate:   Date;
  label:     string;
} {
  const now   = new Date();
  const year  = params.year  ?? now.getFullYear();
  const month = params.month ?? now.getMonth() + 1; // 1-based

  // When `period` is explicit, derive date range from it
  if (params.period) {
    switch (params.period) {
      case "this_month": {
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
        const end   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1);
        return { startDate: start, endDate: end, label: fmtLabel(start) };
      }
      case "last_month": {
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
        const end   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) - 1);
        return { startDate: start, endDate: end, label: fmtLabel(start) };
      }
      case "3m": {
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 1));
        return {
          startDate: start,
          endDate:   new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1),
          label:     "Last 3 Months",
        };
      }
      case "6m": {
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
        return {
          startDate: start,
          endDate:   new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1),
          label:     "Last 6 Months",
        };
      }
      case "ytd": {
        const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
        return {
          startDate: start,
          endDate:   now,
          label:     `YTD ${now.getUTCFullYear()}`,
        };
      }
      case "all_time": {
        return {
          startDate: new Date("2000-01-01T00:00:00.000Z"),
          endDate:   new Date("2099-12-31T23:59:59.999Z"),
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

  // Default: month + year — use UTC to match DB timestamps from DATE_TRUNC
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end   = new Date(Date.UTC(year, month, 1) - 1);
  return { startDate: start, endDate: end, label: fmtLabel(start) };
}

function fmtLabel(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

// ─── Row type from leaderboard_stats ─────────────────────────────────────────

interface LeaderboardRow {
  consultant_id: string;
  rep_name:      string;
  avatar_url:    string | null;
  team_id:       string | null;
  month:         string;
  source:        string | null;
  net_deals:     number;
  cancelled_deals: number;
  gross_deals:   number;
  total_kw:      number;
  total_revenue: number;
  avg_dollar_per_watt: number;
}

// ─── Aggregation helper ───────────────────────────────────────────────────────

interface AggregatedRep {
  consultantId:    string;
  name:            string;
  avatarUrl:       string | null;
  teamId:          string | null;
  netDeals:        number;
  cancelledDeals:  number;
  grossDeals:      number;
  totalKw:         number;
  totalRevenue:    number;
}

function aggregateRows(rows: LeaderboardRow[]): AggregatedRep[] {
  const map = new Map<string, AggregatedRep>();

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

  return Array.from(map.values());
}

// ─── Battery count lookup ─────────────────────────────────────────────────────
// The materialized view does not store battery_count, so we fetch it separately
// per consultant for the date range to calculate accurate commission.

interface BatteryLookup {
  consultantId: string;
  batteries:    number;
}

async function getBatteryCounts(
  supabase: Awaited<ReturnType<typeof createServiceClient>>,
  consultantIds: string[],
  startDate: Date,
  endDate: Date
): Promise<Map<string, number>> {
  if (consultantIds.length === 0) return new Map();

  const { data, error } = await supabase
    .from("deals")
    .select("consultant_id, battery_count")
    .in("consultant_id", consultantIds)
    .eq("is_cancelled", false)
    .gte("closed_date", startDate.toISOString())
    .lte("closed_date", endDate.toISOString());

  if (error || !data) return new Map();

  const result = new Map<string, number>();
  for (const row of data as { consultant_id: string; battery_count: number | null }[]) {
    const prev = result.get(row.consultant_id) ?? 0;
    result.set(row.consultant_id, prev + (row.battery_count ?? 0));
  }
  return result;
}

// ─── Sort helper ──────────────────────────────────────────────────────────────

function sortRankings(
  rankings: LeaderboardRanking[],
  metric: z.infer<typeof QuerySchema>["metric"]
): LeaderboardRanking[] {
  return [...rankings].sort((a, b) => {
    switch (metric) {
      case "kw":
        return b.kw - a.kw;
      case "revenue":
        return b.revenue - a.revenue;
      case "commission":
        return b.estimatedCommission - a.estimatedCommission;
      case "avg_dollar_per_watt":
        return b.dollarPerWatt - a.dollarPerWatt;
      case "deals":
      default:
        // Primary: net deals; tiebreaker: revenue
        if (b.deals !== a.deals) return b.deals - a.deals;
        return b.revenue - a.revenue;
    }
  });
}

// ─── GET handler ──────────────────────────────────────────────────────────────

export async function GET(request: NextRequest): Promise<NextResponse> {
  // Parse + validate query params
  const searchParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = QuerySchema.safeParse(searchParams);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", code: "INVALID_PARAMS", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const params = parsed.data;

  // Resolve date range
  let startDate: Date;
  let endDate:   Date;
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

  // Build Supabase query against materialized view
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
    console.error("[leaderboard] query error:", queryError);
    return NextResponse.json(
      { error: "Failed to fetch leaderboard data", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  if (!rows || rows.length === 0) {
    const emptyResponse: LeaderboardResponse = {
      period:   periodLabel,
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

  // Team view: aggregate rows by team instead of individual
  if (params.view === "team") {
    return buildTeamResponse(rows as LeaderboardRow[], supabase, startDate, endDate, periodLabel, params.metric);
  }

  // Individual view
  const aggregated = aggregateRows(rows as LeaderboardRow[]);

  // Fetch battery counts for all consultants in range
  const consultantIds = aggregated.map((r) => r.consultantId);
  const batteryMap    = await getBatteryCounts(supabase, consultantIds, startDate, endDate);

  // Build rankings
  const rawRankings: LeaderboardRanking[] = aggregated.map((rep) => {
    const batteries         = batteryMap.get(rep.consultantId) ?? 0;
    const estimatedCommission = calcSolarCommission(rep.totalKw, batteries);
    const dollarPerWatt     = rep.totalKw > 0
      ? rep.totalRevenue / (rep.totalKw * 1000)
      : 0;

    return {
      rank:               0, // assigned after sort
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

  const sorted   = sortRankings(rawRankings, params.metric);
  const rankings = sorted.map((r, i) => ({ ...r, rank: i + 1 }));

  // Summary
  const totalNetDeals       = rankings.reduce((s, r) => s + r.netDeals, 0);
  const totalCancelledDeals = rankings.reduce((s, r) => s + r.cancelledDeals, 0);
  const totalKw             = rankings.reduce((s, r) => s + r.kw, 0);
  const totalRevenue        = rankings.reduce((s, r) => s + r.revenue, 0);
  const totalCommission     = rankings.reduce((s, r) => s + r.estimatedCommission, 0);

  const summary: LeaderboardSummary = {
    totalDeals:      totalNetDeals + totalCancelledDeals,
    netDeals:        totalNetDeals,
    cancelledDeals:  totalCancelledDeals,
    totalKw:         Math.round(totalKw * 100) / 100,
    totalRevenue:    Math.round(totalRevenue * 100) / 100,
    totalCommission: Math.round(totalCommission * 100) / 100,
    avgRevenue:      rankings.length > 0
      ? Math.round((totalRevenue / rankings.length) * 100) / 100
      : 0,
  };

  const response: LeaderboardResponse = {
    period:  periodLabel,
    summary,
    rankings,
  };

  return NextResponse.json(response);
}

// ─── Team view builder ────────────────────────────────────────────────────────

async function buildTeamResponse(
  rows:        LeaderboardRow[],
  supabase:    Awaited<ReturnType<typeof createServiceClient>>,
  startDate:   Date,
  endDate:     Date,
  periodLabel: string,
  metric:      z.infer<typeof QuerySchema>["metric"]
): Promise<NextResponse> {
  // Fetch team names for all team_ids present
  const teamIds = Array.from(new Set(rows.map((r) => r.team_id).filter(Boolean))) as string[];

  let teamNameMap = new Map<string, string>();
  if (teamIds.length > 0) {
    const { data: teams } = await supabase
      .from("teams")
      .select("id, name")
      .in("id", teamIds);

    if (teams) {
      for (const t of teams as { id: string; name: string }[]) {
        teamNameMap.set(t.id, t.name);
      }
    }
  }

  // Aggregate by team
  const teamMap = new Map<string, {
    teamId:         string;
    teamName:       string;
    netDeals:       number;
    cancelledDeals: number;
    grossDeals:     number;
    totalKw:        number;
    totalRevenue:   number;
  }>();

  for (const row of rows) {
    const teamId   = row.team_id ?? "unassigned";
    const teamName = teamId !== "unassigned" ? (teamNameMap.get(teamId) ?? teamId) : "Unassigned";
    const existing = teamMap.get(teamId);

    if (existing) {
      existing.netDeals       += row.net_deals;
      existing.cancelledDeals += row.cancelled_deals;
      existing.grossDeals     += row.gross_deals;
      existing.totalKw        += Number(row.total_kw);
      existing.totalRevenue   += Number(row.total_revenue);
    } else {
      teamMap.set(teamId, {
        teamId,
        teamName,
        netDeals:       row.net_deals,
        cancelledDeals: row.cancelled_deals,
        grossDeals:     row.gross_deals,
        totalKw:        Number(row.total_kw),
        totalRevenue:   Number(row.total_revenue),
      });
    }
  }

  // Fetch battery counts per team (join via consultant → team)
  const allConsultantIds = Array.from(new Set(rows.map((r) => r.consultant_id)));
  const batteryMap = await getBatteryCounts(supabase, allConsultantIds, startDate, endDate);

  // Map consultant → team for battery rollup
  const consultantTeamMap = new Map<string, string>();
  for (const row of rows) {
    consultantTeamMap.set(row.consultant_id, row.team_id ?? "unassigned");
  }

  const teamBatteryMap = new Map<string, number>();
  for (const [consultantId, batteries] of Array.from(batteryMap.entries())) {
    const teamId = consultantTeamMap.get(consultantId) ?? "unassigned";
    teamBatteryMap.set(teamId, (teamBatteryMap.get(teamId) ?? 0) + batteries);
  }

  // Build team rankings
  const rawRankings: LeaderboardRanking[] = Array.from(teamMap.values()).map((team) => {
    const batteries           = teamBatteryMap.get(team.teamId) ?? 0;
    const estimatedCommission = calcSolarCommission(team.totalKw, batteries);
    const dollarPerWatt       = team.totalKw > 0
      ? team.totalRevenue / (team.totalKw * 1000)
      : 0;

    return {
      rank:               0,
      userId:             team.teamId,
      name:               team.teamName,
      avatarUrl:          null,
      initials:           deriveInitials(team.teamName),
      teamId:             team.teamId,
      teamName:           team.teamName,
      deals:              team.netDeals,
      netDeals:           team.netDeals,
      cancelledDeals:     team.cancelledDeals,
      kw:                 Math.round(team.totalKw * 100) / 100,
      revenue:            Math.round(team.totalRevenue * 100) / 100,
      estimatedCommission: Math.round(estimatedCommission * 100) / 100,
      dollarPerWatt:      Math.round(dollarPerWatt * 10000) / 10000,
    };
  });

  const metricKey = metric as z.infer<typeof QuerySchema>["metric"];
  const sorted    = sortRankings(rawRankings, metricKey);
  const rankings  = sorted.map((r, i) => ({ ...r, rank: i + 1 }));

  const totalNetDeals       = rankings.reduce((s, r) => s + r.netDeals, 0);
  const totalCancelledDeals = rankings.reduce((s, r) => s + r.cancelledDeals, 0);
  const totalKw             = rankings.reduce((s, r) => s + r.kw, 0);
  const totalRevenue        = rankings.reduce((s, r) => s + r.revenue, 0);
  const totalCommission     = rankings.reduce((s, r) => s + r.estimatedCommission, 0);

  const summary: LeaderboardSummary = {
    totalDeals:      totalNetDeals + totalCancelledDeals,
    netDeals:        totalNetDeals,
    cancelledDeals:  totalCancelledDeals,
    totalKw:         Math.round(totalKw * 100) / 100,
    totalRevenue:    Math.round(totalRevenue * 100) / 100,
    totalCommission: Math.round(totalCommission * 100) / 100,
    avgRevenue:      rankings.length > 0
      ? Math.round((totalRevenue / rankings.length) * 100) / 100
      : 0,
  };

  const response: LeaderboardResponse = {
    period:  periodLabel,
    summary,
    rankings,
  };

  return NextResponse.json(response);
}
