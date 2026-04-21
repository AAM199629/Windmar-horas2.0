/**
 * GET  /api/sales/deals/[id] — Fetch a single deal by UUID with joined relations.
 * PATCH /api/sales/deals/[id] — Update limited fields: stage, install_date,
 *                                permit_number, permit_status.
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import type { Deal } from "@/types";

// ─── PATCH body schema ────────────────────────────────────────────────────────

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

const PatchBodySchema = z
  .object({
    stage:          z.enum(DEAL_STAGES).optional(),
    install_date:   z.string().datetime({ offset: true }).nullable().optional(),
    permit_number:  z.string().max(100).nullable().optional(),
    permit_status:  z.string().max(100).nullable().optional(),
  })
  .strict()
  .refine((body) => Object.keys(body).length > 0, {
    message: "Request body must contain at least one updatable field",
  });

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
    id:             row.id,
    zohoId:         row.zoho_id,
    dealCode:       row.deal_code,
    leadId:         row.lead_id,
    consultantId:   row.consultant_id,
    salesAssistId:  row.sales_assist_id,
    customerName:   row.customer_name,
    address:        row.address,
    municipio:      row.municipio,
    stage:          row.stage as Deal["stage"],
    systemSizeKw:   row.system_size_kw,
    batteryCount:   row.battery_count,
    epcValue:       row.epc_value,
    closedDate:     row.closed_date,
    installDate:    row.install_date,
    permitNumber:   row.permit_number,
    permitStatus:   row.permit_status,
    utility:        row.utility,
    financingType:  row.financing_type,
    source:         row.source,
    stageChangedAt: row.stage_changed_at,
    isCancelled:    row.is_cancelled,
    createdAt:      row.created_at,
    updatedAt:      row.updated_at,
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

// ─── Typed DB update payload ──────────────────────────────────────────────────
// The generated Database stub resolves table types to `never`, so we define the
// update shape explicitly and cast at the call site to avoid `any`.

interface DealUpdatePayload {
  stage?: string;
  stage_changed_at?: string;
  is_cancelled?: boolean;
  install_date?: string | null;
  permit_number?: string | null;
  permit_status?: string | null;
  updated_at?: string;
}

// ─── Shared select string ─────────────────────────────────────────────────────

const DEAL_SELECT =
  "*, consultant:users!consultant_id(id, name, avatar_url), salesAssist:users!sales_assist_id(id, name)";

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

  // Validate UUID format
  const uuidResult = z.string().uuid().safeParse(id);
  if (!uuidResult.success) {
    return NextResponse.json(
      { error: "Invalid deal ID format", code: "INVALID_ID" },
      { status: 400 }
    );
  }

  const supabase = await createServiceClient();

  const { data: row, error } = await supabase
    .from("deals")
    .select(DEAL_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("[deals/id] GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch deal", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  if (!row) {
    return NextResponse.json(
      { error: "Deal not found", code: "NOT_FOUND" },
      { status: 404 }
    );
  }

  return NextResponse.json(mapRowToDeal(row as DealRow));
}

// ─── PATCH handler ────────────────────────────────────────────────────────────

export async function PATCH(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  const { id } = await context.params;

  // Validate UUID format
  const uuidResult = z.string().uuid().safeParse(id);
  if (!uuidResult.success) {
    return NextResponse.json(
      { error: "Invalid deal ID format", code: "INVALID_ID" },
      { status: 400 }
    );
  }

  // Parse + validate body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body", code: "INVALID_BODY" },
      { status: 400 }
    );
  }

  const parsed = PatchBodySchema.safeParse(body);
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

  const updates = parsed.data;
  const supabase = await createServiceClient();

  // Check deal exists and fetch current stage for stage_changed_at logic
  const { data: existing, error: fetchError } = await supabase
    .from("deals")
    .select("id, stage")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    console.error("[deals/id] PATCH pre-fetch error:", fetchError);
    return NextResponse.json(
      { error: "Failed to fetch deal", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  if (!existing) {
    return NextResponse.json(
      { error: "Deal not found", code: "NOT_FOUND" },
      { status: 404 }
    );
  }

  // Build the typed update payload — only include fields present in body
  const updatePayload: DealUpdatePayload = {};

  if (updates.stage !== undefined) {
    updatePayload.stage = updates.stage;
    // Track stage change timestamp when stage actually changes
    const existingRow = existing as { stage: string };
    if (updates.stage !== existingRow.stage) {
      updatePayload.stage_changed_at = new Date().toISOString();
      // Mark as cancelled if stage transitions to "cancelled"
      updatePayload.is_cancelled = updates.stage === "cancelled";
    }
  }

  if ("install_date" in updates) {
    updatePayload.install_date = updates.install_date ?? null;
  }

  if ("permit_number" in updates) {
    updatePayload.permit_number = updates.permit_number ?? null;
  }

  if ("permit_status" in updates) {
    updatePayload.permit_status = updates.permit_status ?? null;
  }

  // Persist updated_at
  updatePayload.updated_at = new Date().toISOString();

  // The Database stub resolves all table update types to `never` until
  // `supabase gen types` is run against a real project. Cast through unknown
  // so we can pass our strongly-typed DealUpdatePayload without using `any`.
  type SupabaseUpdateFn = (payload: DealUpdatePayload) => ReturnType<ReturnType<typeof supabase.from>["update"]>;
  const dealsTable = supabase.from("deals") as unknown as { update: SupabaseUpdateFn; eq: ReturnType<typeof supabase.from>["eq"] };
  const { error: updateError } = await dealsTable
    .update(updatePayload)
    .eq("id", id);

  if (updateError) {
    console.error("[deals/id] PATCH update error:", updateError);
    return NextResponse.json(
      { error: "Failed to update deal", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  // Fetch and return the updated deal with full relations
  const { data: updatedRow, error: refetchError } = await supabase
    .from("deals")
    .select(DEAL_SELECT)
    .eq("id", id)
    .single();

  if (refetchError || !updatedRow) {
    console.error("[deals/id] PATCH re-fetch error:", refetchError);
    return NextResponse.json(
      { error: "Deal updated but failed to re-fetch", code: "REFETCH_ERROR" },
      { status: 500 }
    );
  }

  return NextResponse.json(mapRowToDeal(updatedRow as DealRow));
}
