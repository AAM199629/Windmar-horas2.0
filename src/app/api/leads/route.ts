/**
 * GET /api/leads
 *
 * Returns paginated, filtered, sorted leads from Supabase.
 *
 * Query params:
 *   page         — page number (default 1)
 *   pageSize     — results per page (default 20, max 100)
 *   status       — filter by LeadStatus (optional)
 *   consultantId — filter by consultant_id UUID (optional)
 *   municipio    — exact match on municipio (optional)
 *   search       — ilike on customer_name, deal_code, address, phone, email (optional)
 *   period       — "this_month" | "last_month" | "3m" | "6m" | "ytd" | "all_time"
 *                  filters by created_at (default "all_time")
 *   sort         — "created_at" | "appointment_date" | "updated_at" (default "created_at")
 *   order        — "asc" | "desc" (default "desc")
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import type { Lead, PaginatedResponse } from "@/types";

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

const SORTABLE_COLUMNS = ["created_at", "appointment_date", "updated_at"] as const;

// ─── Zod schema ───────────────────────────────────────────────────────────────

const QuerySchema = z.object({
  page:         z.coerce.number().int().min(1).default(1),
  pageSize:     z.coerce.number().int().min(1).max(100).default(20),
  status:       z.enum(LEAD_STATUSES).optional(),
  consultantId: z.string().uuid().optional(),
  municipio:    z.string().optional(),
  search:       z.string().optional(),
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
      return null;
  }
}

// ─── DB row → Lead mapper ─────────────────────────────────────────────────────

interface LeadRow {
  id: string;
  zoho_id: string;
  deal_code: string;
  customer_name: string;
  address: string;
  city: string | null;
  municipio: string | null;
  zip_code: string | null;
  phone: string | null;
  email: string | null;
  status: string;
  source: string | null;
  consultant_id: string | null;
  sales_assist_id: string | null;
  appointment_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  consultant: {
    id: string;
    name: string;
    avatar_url: string | null;
  } | null;
}

function mapRowToLead(row: LeadRow): Lead {
  return {
    id:              row.id,
    zohoId:          row.zoho_id,
    dealCode:        row.deal_code,
    customerName:    row.customer_name,
    address:         row.address,
    city:            row.city,
    municipio:       row.municipio,
    zipCode:         row.zip_code,
    phone:           row.phone,
    email:           row.email,
    status:          row.status as Lead["status"],
    source:          row.source,
    consultantId:    row.consultant_id,
    salesAssistId:   row.sales_assist_id,
    appointmentDate: row.appointment_date,
    notes:           row.notes,
    createdAt:       row.created_at,
    updatedAt:       row.updated_at,
    consultant: row.consultant
      ? {
          id:        row.consultant.id,
          name:      row.consultant.name,
          avatarUrl: row.consultant.avatar_url,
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

  const {
    page, pageSize, status, consultantId, municipio,
    search, period, sort, order,
  } = parsed.data;

  const supabase = await createServiceClient();

  let query = supabase
    .from("leads")
    .select(
      "*, consultant:users!consultant_id(id, name, avatar_url)",
      { count: "exact" }
    );

  // ── Filters ────────────────────────────────────────────────────────────────

  if (status) {
    query = query.eq("status", status);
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
      `customer_name.ilike.${term},deal_code.ilike.${term},address.ilike.${term},phone.ilike.${term},email.ilike.${term}`
    );
  }

  const dateRange = resolvePeriodRange(period);
  if (dateRange) {
    query = query
      .gte("created_at", dateRange.startDate.toISOString())
      .lte("created_at", dateRange.endDate.toISOString());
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
    console.error("[leads] query error:", queryError);
    return NextResponse.json(
      { error: "Failed to fetch leads", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  const total      = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const leads      = (rows as LeadRow[]).map(mapRowToLead);

  const response: PaginatedResponse<Lead> = {
    data:       leads,
    count:      total,
    page,
    pageSize,
    totalPages,
  };

  return NextResponse.json(response);
}
