/**
 * GET /api/sales/deals
 *
 * Returns paginated, filtered, sorted deals from Supabase.
 *
 * Query params:
 *   page         — page number (default 1)
 *   pageSize     — results per page (default 20, max 100)
 *   stage        — filter by DealStage (optional)
 *   search       — ilike search on customer_name, deal_code, address (optional)
 *   consultantId — filter by consultant_id (optional)
 *   municipio    — filter by municipio (optional)
 *   period       — "this_month" | "last_month" | "3m" | "6m" | "ytd" | "all_time"
 *                  filters by closed_date (optional, default "all_time")
 *   sort         — column to sort by (default "created_at")
 *   order        — "asc" | "desc" (default "desc")
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import type { Deal, PaginatedResponse } from "@/types";

// ─── Zod schema ───────────────────────────────────────────────────────────────

const DEAL_STAGES = [
  "signed",
  "pre_engineering",
  "engineering_complete",
  "ntp_submitted",
  "ntp_approved",
  "permit_submitted",
  "permit_approved",
  "installation_scheduled",
  "installed",
  "inspection_passed",
  "pto_submitted",
  "pto_approved",
  "cancelled",
] as const;

const SORTABLE_COLUMNS = [
  "created_at",
  "updated_at",
  "closed_date",
  "install_date",
  "system_size_kw",
  "epc_value",
  "customer_name",
  "deal_code",
  "stage",
] as const;

const PERIOD_VALUES = [
  "this_month",
  "last_month",
  "3m",
  "6m",
  "ytd",
  "all_time",
] as const;

const QuerySchema = z.object({
  page:         z.coerce.number().int().min(1).default(1),
  pageSize:     z.coerce.number().int().min(1).max(100).default(20),
  stage:        z.enum(DEAL_STAGES).optional(),
  search:       z.string().optional(),
  consultantId: z.string().uuid().optional(),
  municipio:    z.string().optional(),
  period:       z.enum(PERIOD_VALUES).default("all_time"),
  sort:         z.enum(SORTABLE_COLUMNS).default("created_at"),
  order:        z.enum(["asc", "desc"]).default("desc"),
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
      return null; // no date filter applied
  }
}

// ─── DB row → Deal mapper ─────────────────────────────────────────────────────

interface DealRow {
  id: string;
  zoho_id: string;
  deal_code: string;
  lead_id: string | null;
  consultant_id: string | null;
  sales_assist_id: string | null;
  customer_name: string;
  address: string;
  municipio: string | null;
  stage: string;
  system_size_kw: number | null;
  battery_count: number | null;
  epc_value: number | null;
  closed_date: string | null;
  install_date: string | null;
  permit_number: string | null;
  permit_status: string | null;
  utility: string;
  financing_type: string | null;
  source: string | null;
  stage_changed_at: string | null;
  is_cancelled: boolean;
  created_at: string;
  updated_at: string;
  consultant: {
    id: string;
    name: string;
    avatar_url: string | null;
  } | null;
  salesAssist: {
    id: string;
    name: string;
  } | null;
}

function mapRowToDeal(row: DealRow): Deal {
  return {
    id:              row.id,
    zohoId:          row.zoho_id,
    dealCode:        row.deal_code,
    leadId:          row.lead_id,
    consultantId:    row.consultant_id,
    salesAssistId:   row.sales_assist_id,
    customerName:    row.customer_name,
    address:         row.address,
    municipio:       row.municipio,
    stage:           row.stage as Deal["stage"],
    systemSizeKw:    row.system_size_kw,
    batteryCount:    row.battery_count,
    epcValue:        row.epc_value,
    closedDate:      row.closed_date,
    installDate:     row.install_date,
    permitNumber:    row.permit_number,
    permitStatus:    row.permit_status,
    utility:         row.utility,
    financingType:   row.financing_type,
    source:          row.source,
    stageChangedAt:  row.stage_changed_at,
    isCancelled:     row.is_cancelled,
    createdAt:       row.created_at,
    updatedAt:       row.updated_at,
    consultant: row.consultant
      ? {
          id:        row.consultant.id,
          name:      row.consultant.name,
          avatarUrl: row.consultant.avatar_url,
        }
      : null,
    salesAssist: row.salesAssist
      ? {
          id:   row.salesAssist.id,
          name: row.salesAssist.name,
        }
      : null,
  };
}

// ─── GET handler ──────────────────────────────────────────────────────────────

export async function GET(request: NextRequest): Promise<NextResponse> {
  // Parse + validate query params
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

  const params = parsed.data;
  const { page, pageSize, stage, search, consultantId, municipio, period, sort, order } = params;

  const supabase = await createServiceClient();

  // Build select with joined relations
  let query = supabase
    .from("deals")
    .select(
      "*, consultant:users!consultant_id(id, name, avatar_url), salesAssist:users!sales_assist_id(id, name)",
      { count: "exact" }
    );

  // ── Filters ────────────────────────────────────────────────────────────────

  if (stage) {
    query = query.eq("stage", stage);
  }

  if (consultantId) {
    query = query.eq("consultant_id", consultantId);
  }

  if (municipio) {
    query = query.eq("municipio", municipio);
  }

  if (search && search.trim().length > 0) {
    const term = `%${search.trim()}%`;
    query = query.or(
      `customer_name.ilike.${term},deal_code.ilike.${term},address.ilike.${term}`
    );
  }

  // Period filter — applied to closed_date
  const dateRange = resolvePeriodRange(period);
  if (dateRange) {
    query = query
      .gte("closed_date", dateRange.startDate.toISOString())
      .lte("closed_date", dateRange.endDate.toISOString());
  }

  // ── Sorting ────────────────────────────────────────────────────────────────

  query = query.order(sort, { ascending: order === "asc" });

  // ── Pagination ─────────────────────────────────────────────────────────────

  const from = (page - 1) * pageSize;
  const to   = from + pageSize - 1;
  query = query.range(from, to);

  // ── Execute ────────────────────────────────────────────────────────────────

  const { data: rows, error: queryError, count } = await query;

  if (queryError) {
    console.error("[deals] query error:", queryError);
    return NextResponse.json(
      { error: "Failed to fetch deals", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  const total      = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const deals      = (rows as DealRow[]).map(mapRowToDeal);

  const response: PaginatedResponse<Deal> = {
    data:       deals,
    count:      total,
    page,
    pageSize,
    totalPages,
  };

  return NextResponse.json(response);
}
