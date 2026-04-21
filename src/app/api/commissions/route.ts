/**
 * GET /api/commissions
 *
 * Returns paginated, filtered commissions from Supabase.
 *
 * Query params:
 *   page       — page number (default 1)
 *   pageSize   — results per page (default 20, max 100)
 *   status     — filter by CommissionStatus (optional)
 *   type       — filter by CommissionType (optional)
 *   userId     — filter by user_id UUID (optional)
 *   period     — "this_month" | "last_month" | "3m" | "6m" | "ytd" | "all_time" (default "all_time")
 *   sort       — "created_at" | "amount" | "payment_date" (default "created_at")
 *   order      — "asc" | "desc" (default "desc")
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import type { Commission, PaginatedResponse } from "@/types";

// ─── Zod schema ───────────────────────────────────────────────────────────────

const COMMISSION_STATUSES = ["estimated", "partial", "paid", "chargeback"] as const;
const COMMISSION_TYPES    = ["solar", "battery", "roofing", "override", "bonus"] as const;
const PERIOD_VALUES       = ["this_month", "last_month", "3m", "6m", "ytd", "all_time"] as const;
const SORTABLE_COLUMNS    = ["created_at", "amount", "payment_date"] as const;

const QuerySchema = z.object({
  page:     z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status:   z.enum(COMMISSION_STATUSES).optional(),
  type:     z.enum(COMMISSION_TYPES).optional(),
  userId:   z.string().uuid().optional(),
  period:   z.enum(PERIOD_VALUES).default("all_time"),
  sort:     z.enum(SORTABLE_COLUMNS).default("created_at"),
  order:    z.enum(["asc", "desc"]).default("desc"),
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

// ─── DB row type ──────────────────────────────────────────────────────────────

interface CommissionRow {
  id:               string;
  deal_id:          string;
  user_id:          string;
  type:             string;
  line_level:       string;
  amount:           number;
  status:           string;
  paid_amount:      number;
  chargeback_amount: number;
  payment_date:     string | null;
  approved_at:      string | null;
  created_at:       string;
  updated_at:       string;
  deal: {
    id:             string;
    deal_code:      string;
    customer_name:  string;
    system_size_kw: number | null;
  } | null;
}

// ─── Row → Commission mapper ──────────────────────────────────────────────────

function mapRowToCommission(row: CommissionRow): Commission {
  return {
    id:               row.id,
    dealId:           row.deal_id,
    userId:           row.user_id,
    type:             row.type as Commission["type"],
    lineLevel:        row.line_level as Commission["lineLevel"],
    amount:           Number(row.amount),
    status:           row.status as Commission["status"],
    paidAmount:       Number(row.paid_amount),
    chargebackAmount: Number(row.chargeback_amount),
    paymentDate:      row.payment_date,
    approvedAt:       row.approved_at,
    createdAt:        row.created_at,
    updatedAt:        row.updated_at,
    deal: row.deal
      ? {
          id:            row.deal.id,
          dealCode:      row.deal.deal_code,
          customerName:  row.deal.customer_name,
          systemSizeKw:  row.deal.system_size_kw,
        }
      : null,
  };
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

  const { page, pageSize, status, type, userId, period, sort, order } = parsed.data;

  const supabase = await createServiceClient();

  // Map sort param to actual column name
  const sortColumn = sort === "payment_date" ? "payment_date" : sort;

  let query = supabase
    .from("commissions")
    .select(
      "*, deal:deals!deal_id(id, deal_code, customer_name, system_size_kw)",
      { count: "exact" }
    );

  // ── Filters ────────────────────────────────────────────────────────────────

  if (status) {
    query = query.eq("status", status);
  }

  if (type) {
    query = query.eq("type", type);
  }

  if (userId) {
    query = query.eq("user_id", userId);
  }

  // Period filter — applied to created_at
  const dateRange = resolvePeriodRange(period);
  if (dateRange) {
    query = query
      .gte("created_at", dateRange.startDate.toISOString())
      .lte("created_at", dateRange.endDate.toISOString());
  }

  // ── Sorting ────────────────────────────────────────────────────────────────

  query = query.order(sortColumn, { ascending: order === "asc", nullsFirst: false });

  // ── Pagination ─────────────────────────────────────────────────────────────

  const from = (page - 1) * pageSize;
  const to   = from + pageSize - 1;
  query = query.range(from, to);

  // ── Execute ────────────────────────────────────────────────────────────────

  const { data: rows, error: queryError, count } = await query;

  if (queryError) {
    console.error("[commissions] query error:", queryError);
    return NextResponse.json(
      { error: "Failed to fetch commissions", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  const total        = count ?? 0;
  const totalPages   = Math.max(1, Math.ceil(total / pageSize));
  const commissions  = (rows as CommissionRow[]).map(mapRowToCommission);

  const response: PaginatedResponse<Commission> = {
    data:       commissions,
    count:      total,
    page,
    pageSize,
    totalPages,
  };

  return NextResponse.json(response);
}
