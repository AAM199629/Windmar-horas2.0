/**
 * GET /api/leads/calendar
 *
 * Returns leads that have an appointment_date within the requested month.
 *
 * Query params:
 *   month        — 1–12 (required)
 *   year         — 4-digit year (required)
 *   consultantId — filter by consultant_id UUID (optional)
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import type { LeadStatus } from "@/types";

// ─── Zod schema ───────────────────────────────────────────────────────────────

const QuerySchema = z.object({
  month:        z.coerce.number().int().min(1).max(12),
  year:         z.coerce.number().int().min(2000).max(2100),
  consultantId: z.string().uuid().optional(),
});

// ─── Response shapes ──────────────────────────────────────────────────────────

interface AppointmentItem {
  id:              string;
  customerName:    string;
  appointmentDate: string;
  status:          LeadStatus;
  consultant:      { id: string; name: string } | null;
  address:         string;
  phone:           string | null;
}

interface CalendarResponse {
  appointments: AppointmentItem[];
}

// ─── DB row type ──────────────────────────────────────────────────────────────

interface CalendarRow {
  id:               string;
  customer_name:    string;
  appointment_date: string;
  status:           string;
  address:          string;
  phone:            string | null;
  consultant: {
    id:   string;
    name: string;
  } | null;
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

  const { month, year, consultantId } = parsed.data;

  // month is 1-based from the query param; Date.UTC month is 0-based
  const monthIndex = month - 1;
  const rangeStart = new Date(Date.UTC(year, monthIndex, 1));
  const rangeEnd   = new Date(Date.UTC(year, monthIndex + 1, 1) - 1);

  const supabase = await createServiceClient();

  let query = supabase
    .from("leads")
    .select("id, customer_name, appointment_date, status, address, phone, consultant:users!consultant_id(id, name)")
    .gte("appointment_date", rangeStart.toISOString())
    .lte("appointment_date", rangeEnd.toISOString())
    .order("appointment_date", { ascending: true });

  if (consultantId) {
    query = query.eq("consultant_id", consultantId);
  }

  const { data: rows, error: queryError } = await query;

  if (queryError) {
    console.error("[leads/calendar] query error:", queryError);
    return NextResponse.json(
      { error: "Failed to fetch calendar appointments", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  const appointments: AppointmentItem[] = (rows as CalendarRow[]).map((row) => ({
    id:              row.id,
    customerName:    row.customer_name,
    appointmentDate: row.appointment_date,
    status:          row.status as LeadStatus,
    consultant:      row.consultant
      ? { id: row.consultant.id, name: row.consultant.name }
      : null,
    address:         row.address,
    phone:           row.phone,
  }));

  const response: CalendarResponse = { appointments };

  return NextResponse.json(response);
}
