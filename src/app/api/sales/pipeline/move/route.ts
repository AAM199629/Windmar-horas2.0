/**
 * POST /api/sales/pipeline/move
 *
 * Moves a deal card from one Kanban column to another by updating its stage.
 * Cannot be used to cancel a deal — use PATCH /api/sales/deals/[id] for that.
 *
 * Request body:
 *   dealId   — UUID of the deal to move
 *   newStage — target DealStage (must not be "cancelled")
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import type { Deal } from "@/types";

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

const BodySchema = z.object({
  dealId:   z.string().uuid(),
  newStage: z.enum(DEAL_STAGES),
});

// ─── DB row → Deal mapper ─────────────────────────────────────────────────────

interface DealRow {
  id:               string;
  zoho_id:          string;
  deal_code:        string;
  lead_id:          string | null;
  consultant_id:    string | null;
  sales_assist_id:  string | null;
  customer_name:    string;
  address:          string;
  municipio:        string | null;
  stage:            string;
  system_size_kw:   number | null;
  battery_count:    number | null;
  epc_value:        number | null;
  closed_date:      string | null;
  install_date:     string | null;
  permit_number:    string | null;
  permit_status:    string | null;
  utility:          string;
  financing_type:   string | null;
  source:           string | null;
  stage_changed_at: string | null;
  is_cancelled:     boolean;
  created_at:       string;
  updated_at:       string;
  consultant: {
    id:         string;
    name:       string;
    avatar_url: string | null;
  } | null;
  salesAssist: {
    id:   string;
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

interface DealUpdatePayload {
  stage:            string;
  stage_changed_at: string;
  updated_at:       string;
}

// ─── Shared select string ─────────────────────────────────────────────────────

const DEAL_SELECT =
  "*, consultant:users!consultant_id(id, name, avatar_url), salesAssist:users!sales_assist_id(id, name)";

// ─── POST handler ─────────────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  // Parse + validate request body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body", code: "INVALID_BODY" },
      { status: 400 }
    );
  }

  const parsed = BodySchema.safeParse(body);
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

  const { dealId, newStage } = parsed.data;

  // Reject moves to "cancelled" — use PATCH /api/sales/deals/[id] instead
  if (newStage === "cancelled") {
    return NextResponse.json(
      {
        error: "Cannot move a deal to 'cancelled' via this endpoint. Use PATCH /api/sales/deals/[id] to cancel a deal.",
        code:  "INVALID_STAGE",
      },
      { status: 400 }
    );
  }

  const supabase = await createServiceClient();

  // Fetch the deal to verify it exists and is not already cancelled
  const { data: existing, error: fetchError } = await supabase
    .from("deals")
    .select("id, stage, is_cancelled")
    .eq("id", dealId)
    .maybeSingle();

  if (fetchError) {
    console.error("[pipeline/move] fetch error:", fetchError);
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

  const existingRow = existing as { id: string; stage: string; is_cancelled: boolean };

  if (existingRow.is_cancelled) {
    return NextResponse.json(
      {
        error: "Cannot move a cancelled deal. Restore it first via PATCH /api/sales/deals/[id].",
        code:  "DEAL_CANCELLED",
      },
      { status: 400 }
    );
  }

  // Build update payload
  const now = new Date().toISOString();
  const updatePayload: DealUpdatePayload = {
    stage:            newStage,
    stage_changed_at: now,
    updated_at:       now,
  };

  // The Database stub resolves all table update types to `never` until
  // `supabase gen types` is run against a real project. Cast through unknown
  // so we can pass our strongly-typed DealUpdatePayload without using `any`.
  type SupabaseUpdateFn = (payload: DealUpdatePayload) => ReturnType<ReturnType<typeof supabase.from>["update"]>;
  const dealsTable = supabase.from("deals") as unknown as { update: SupabaseUpdateFn; eq: ReturnType<typeof supabase.from>["eq"] };
  const { error: updateError } = await dealsTable
    .update(updatePayload)
    .eq("id", dealId);

  if (updateError) {
    console.error("[pipeline/move] update error:", updateError);
    return NextResponse.json(
      { error: "Failed to update deal stage", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  // Fire-and-forget leaderboard refresh — do not await or let errors propagate
  supabase.rpc("refresh_leaderboard").then(({ error }) => {
    if (error) {
      console.warn("[pipeline/move] leaderboard refresh failed:", error);
    }
  });

  // Fetch and return the updated deal with full relations
  const { data: updatedRow, error: refetchError } = await supabase
    .from("deals")
    .select(DEAL_SELECT)
    .eq("id", dealId)
    .single();

  if (refetchError || !updatedRow) {
    console.error("[pipeline/move] re-fetch error:", refetchError);
    return NextResponse.json(
      { error: "Deal updated but failed to re-fetch", code: "REFETCH_ERROR" },
      { status: 500 }
    );
  }

  return NextResponse.json(mapRowToDeal(updatedRow as DealRow));
}
