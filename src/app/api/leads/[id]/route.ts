/**
 * GET  /api/leads/[id] — fetch a single lead with consultant join
 * PATCH /api/leads/[id] — update status, appointment_date, or notes
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import type { Lead } from "@/types";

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

// ─── Zod schema for PATCH body ────────────────────────────────────────────────

const PatchSchema = z
  .object({
    status:           z.enum(LEAD_STATUSES).optional(),
    appointment_date: z.string().datetime({ offset: true }).nullable().optional(),
    notes:            z.string().nullable().optional(),
  })
  .strict(); // reject unknown fields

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

// ─── Route params type ────────────────────────────────────────────────────────

interface RouteContext {
  params: Promise<{ id: string }>;
}

// ─── GET handler ──────────────────────────────────────────────────────────────

export async function GET(
  _request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  const { id } = await context.params;

  const supabase = await createServiceClient();

  const { data: row, error: queryError } = await supabase
    .from("leads")
    .select("*, consultant:users!consultant_id(id, name, avatar_url)")
    .eq("id", id)
    .single();

  if (queryError) {
    // PostgREST returns PGRST116 when no rows are found for .single()
    if (queryError.code === "PGRST116") {
      return NextResponse.json(
        { error: "Lead not found", code: "NOT_FOUND" },
        { status: 404 }
      );
    }
    console.error("[leads/[id]] GET query error:", queryError);
    return NextResponse.json(
      { error: "Failed to fetch lead", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  return NextResponse.json(mapRowToLead(row as LeadRow));
}

// ─── PATCH handler ────────────────────────────────────────────────────────────

export async function PATCH(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  const { id } = await context.params;

  // Parse request body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body", code: "INVALID_BODY" },
      { status: 400 }
    );
  }

  const parsed = PatchSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:   "Invalid request body",
        code:    "INVALID_PARAMS",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  // Nothing to update — return 400 rather than a silent no-op
  if (Object.keys(parsed.data).length === 0) {
    return NextResponse.json(
      { error: "No updatable fields provided", code: "INVALID_PARAMS" },
      { status: 400 }
    );
  }

  // Build the update payload — typed as a partial lead update object.
  // Note: Supabase generated types for "leads" may not yet exist in the local
  // schema snapshot, so we cast through unknown to avoid the "never" mismatch.
  // This is the same pattern used elsewhere in this codebase (see convert/route.ts).
  type LeadUpdate = { status?: string; appointment_date?: string | null; notes?: string | null };
  const updatePayload: LeadUpdate = {};

  if (parsed.data.status !== undefined) {
    updatePayload.status = parsed.data.status;
  }
  if ("appointment_date" in parsed.data) {
    updatePayload.appointment_date = parsed.data.appointment_date ?? null;
  }
  if ("notes" in parsed.data) {
    updatePayload.notes = parsed.data.notes ?? null;
  }

  const supabase = await createServiceClient();

  const { data: row, error: updateError } = await supabase
    .from("leads")
    // Cast needed until `supabase gen types` is run to add `leads` to the schema snapshot
    .update(updatePayload as unknown as never)
    .eq("id", id)
    .select("*, consultant:users!consultant_id(id, name, avatar_url)")
    .single();

  if (updateError) {
    if (updateError.code === "PGRST116") {
      return NextResponse.json(
        { error: "Lead not found", code: "NOT_FOUND" },
        { status: 404 }
      );
    }
    console.error("[leads/[id]] PATCH query error:", updateError);
    return NextResponse.json(
      { error: "Failed to update lead", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  return NextResponse.json(mapRowToLead(row as LeadRow));
}
