/**
 * GET /api/leads/export
 *
 * Returns all matching leads as a CSV file download (no pagination).
 *
 * Query params: same filters as /api/leads (no page/pageSize/sort/order)
 *   status       — filter by LeadStatus (optional)
 *   consultantId — filter by consultant_id UUID (optional)
 *   municipio    — exact match on municipio (optional)
 *   search       — ilike on customer_name, deal_code, address, phone, email (optional)
 *   period       — "this_month" | "last_month" | "3m" | "6m" | "ytd" | "all_time" (default "all_time")
 *
 * CSV columns:
 *   Deal Code, Customer Name, Address, Municipio, Zip, Phone, Email,
 *   Status, Source, Consultant, Appointment Date, Created Date
 */

import { NextRequest } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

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
  status:       z.enum(LEAD_STATUSES).optional(),
  consultantId: z.string().uuid().optional(),
  municipio:    z.string().optional(),
  search:       z.string().optional(),
  period:       z.enum(PERIOD_VALUES).default("all_time"),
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

// ─── CSV escape helper ────────────────────────────────────────────────────────

function csvEscape(value: string | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  // Wrap in quotes if the value contains a comma, quote, or newline
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// ─── DB row type ──────────────────────────────────────────────────────────────

interface ExportRow {
  deal_code:        string;
  customer_name:    string;
  address:          string;
  municipio:        string | null;
  zip_code:         string | null;
  phone:            string | null;
  email:            string | null;
  status:           string;
  source:           string | null;
  appointment_date: string | null;
  created_at:       string;
  consultant: {
    name: string;
  } | null;
}

// ─── GET handler ──────────────────────────────────────────────────────────────

export async function GET(request: NextRequest): Promise<Response | NextResponse> {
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

  const { status, consultantId, municipio, search, period } = parsed.data;

  const supabase = await createServiceClient();

  let query = supabase
    .from("leads")
    .select(
      "deal_code, customer_name, address, municipio, zip_code, phone, email, status, source, appointment_date, created_at, consultant:users!consultant_id(name)"
    )
    .order("created_at", { ascending: false });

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

  const { data: rows, error: queryError } = await query;

  if (queryError) {
    console.error("[leads/export] query error:", queryError);
    return NextResponse.json(
      { error: "Failed to export leads", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  // ── Build CSV ─────────────────────────────────────────────────────────────

  const header = "Deal Code,Customer Name,Address,Municipio,Zip,Phone,Email,Status,Source,Consultant,Appointment Date,Created Date";

  const csvRows = (rows as ExportRow[]).map((row) => {
    const cols = [
      csvEscape(row.deal_code),
      csvEscape(row.customer_name),
      csvEscape(row.address),
      csvEscape(row.municipio),
      csvEscape(row.zip_code),
      csvEscape(row.phone),
      csvEscape(row.email),
      csvEscape(row.status),
      csvEscape(row.source),
      csvEscape(row.consultant?.name ?? null),
      csvEscape(row.appointment_date ? new Date(row.appointment_date).toISOString().slice(0, 10) : null),
      csvEscape(new Date(row.created_at).toISOString().slice(0, 10)),
    ];
    return cols.join(",");
  });

  const csv = [header, ...csvRows].join("\n");

  // Filename: leads-export-YYYY-MM-DD.csv using today's UTC date
  const now   = new Date();
  const today = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-${String(now.getUTCDate()).padStart(2, "0")}`;

  return new Response(csv, {
    headers: {
      "Content-Type":        "text/csv",
      "Content-Disposition": `attachment; filename="leads-${today}.csv"`,
    },
  });
}
