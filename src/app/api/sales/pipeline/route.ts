/**
 * GET /api/sales/pipeline
 *
 * Returns all non-cancelled deals grouped by stage for the Kanban board.
 *
 * Query params:
 *   consultantId — filter by consultant_id UUID (optional)
 *   search       — ilike search on customer_name, deal_code (optional)
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import type { Deal, DealStage } from "@/types";

// ─── Stage config ─────────────────────────────────────────────────────────────

const STAGE_ORDER: DealStage[] = [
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
];

const STAGE_LABELS: Record<DealStage, string> = {
  signed:                 "Signed",
  pre_engineering:        "Pre-Engineering",
  engineering_complete:   "Engineering",
  ntp_submitted:          "NTP Submitted",
  ntp_approved:           "NTP Approved",
  permit_submitted:       "Permit Submitted",
  permit_approved:        "Permit Approved",
  installation_scheduled: "Install Scheduled",
  installed:              "Installed",
  inspection_passed:      "Inspection ✓",
  pto_submitted:          "PTO Submitted",
  pto_approved:           "PTO Approved",
  cancelled:              "Cancelled",
};

// ─── Response types ───────────────────────────────────────────────────────────

interface PipelineColumn {
  stage:      DealStage;
  label:      string;
  deals:      Deal[];
  totalCount: number;
  totalKw:    number;
  totalValue: number;
}

interface PipelineResponse {
  columns:    PipelineColumn[];
  totalDeals: number;
}

// ─── Zod schema ───────────────────────────────────────────────────────────────

const QuerySchema = z.object({
  consultantId: z.string().uuid().optional(),
  search:       z.string().optional(),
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

  const { consultantId, search } = parsed.data;

  const supabase = await createServiceClient();

  // Build query — exclude cancelled deals
  let query = supabase
    .from("deals")
    .select(
      "*, consultant:users!consultant_id(id, name, avatar_url), salesAssist:users!sales_assist_id(id, name)"
    )
    .eq("is_cancelled", false);

  // Optional filters
  if (consultantId) {
    query = query.eq("consultant_id", consultantId);
  }

  if (search && search.trim().length > 0) {
    const term = `%${search.trim()}%`;
    query = query.or(`customer_name.ilike.${term},deal_code.ilike.${term}`);
  }

  // Order by stage_changed_at descending within each stage (newest first)
  query = query.order("stage_changed_at", { ascending: false });

  const { data: rows, error: queryError } = await query;

  if (queryError) {
    console.error("[pipeline] query error:", queryError);
    return NextResponse.json(
      { error: "Failed to fetch pipeline data", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  const deals = (rows as DealRow[]).map(mapRowToDeal);

  // Group deals by stage
  const dealsByStage = new Map<DealStage, Deal[]>();
  for (const deal of deals) {
    const stage = deal.stage;
    if (!dealsByStage.has(stage)) {
      dealsByStage.set(stage, []);
    }
    dealsByStage.get(stage)!.push(deal);
  }

  // Build columns for all 12 non-cancelled stages (even if empty)
  const columns: PipelineColumn[] = STAGE_ORDER.map((stage) => {
    const stageDeals = dealsByStage.get(stage) ?? [];
    const totalKw    = stageDeals.reduce((sum, d) => sum + (d.systemSizeKw ?? 0), 0);
    const totalValue = stageDeals.reduce((sum, d) => sum + (d.epcValue ?? 0), 0);

    return {
      stage,
      label:      STAGE_LABELS[stage],
      deals:      stageDeals,
      totalCount: stageDeals.length,
      totalKw,
      totalValue,
    };
  });

  const response: PipelineResponse = {
    columns,
    totalDeals: deals.length,
  };

  return NextResponse.json(response);
}
