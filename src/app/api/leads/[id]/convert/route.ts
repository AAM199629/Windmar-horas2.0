/**
 * POST /api/leads/[id]/convert
 *
 * Manually converts a lead to a deal. Used when a deal was created in Zoho but
 * the webhook-driven lead→deal link failed (race condition, delivery failure, etc.).
 *
 * Body (optional):
 *   { dealId?: string }  — UUID of an existing deal row in Supabase.
 *                          If omitted, the lead is marked "sold" and awaits Zoho deal creation.
 *
 * Returns:
 *   { ok: true, lead: LeadRow, dealLinked: boolean }
 */

import { NextRequest } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { logSync } from "@/lib/zoho/sync-log";

// ─── Types ────────────────────────────────────────────────────────────────────

interface LeadRow {
  id: string;
  status: string;
  [key: string]: unknown;
}

interface DealRow {
  id: string;
  lead_id: string | null;
}

// Cast-through helpers
type LeadQueryBuilder = {
  select: (cols: string) => {
    eq: (col: string, val: string) => {
      maybeSingle: () => Promise<{ data: LeadRow | null; error: { message: string } | null }>;
      single: () => Promise<{ data: LeadRow | null; error: { message: string } | null }>;
    };
  };
  update: (payload: Record<string, unknown>) => {
    eq: (col: string, val: string) => {
      select: (cols: string) => {
        single: () => Promise<{ data: LeadRow | null; error: { message: string } | null }>;
      };
    };
  };
};

type DealQueryBuilder = {
  select: (cols: string) => {
    eq: (col: string, val: string) => {
      maybeSingle: () => Promise<{ data: DealRow | null; error: { message: string } | null }>;
    };
  };
  update: (payload: Record<string, unknown>) => {
    eq: (col: string, val: string) => Promise<{ error: { message: string } | null }>;
  };
};

// ─── Zod schema ───────────────────────────────────────────────────────────────

const ConvertBodySchema = z.object({
  dealId: z.string().uuid().optional(),
});

// ─── Route params ──────────────────────────────────────────────────────────────

interface RouteParams {
  params: Promise<{ id: string }>;
}

// ─── POST handler ─────────────────────────────────────────────────────────────

export async function POST(
  request: NextRequest,
  { params }: RouteParams
): Promise<Response> {
  const { id } = await params;

  // ── Parse + validate request body ─────────────────────────────────────────
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    // Empty body is valid — treat as { dealId: undefined }
    body = {};
  }

  const parsed = ConvertBodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.message, code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const { dealId } = parsed.data;

  // ── Supabase service client ────────────────────────────────────────────────
  const supabase = await createServiceClient();
  const leadTable = supabase.from("leads") as unknown as LeadQueryBuilder;
  const dealTable = supabase.from("deals") as unknown as DealQueryBuilder;

  // ── 1. Fetch the lead ──────────────────────────────────────────────────────
  const { data: lead, error: leadError } = await leadTable
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (leadError) {
    return Response.json(
      { error: leadError.message, code: "DB_ERROR" },
      { status: 500 }
    );
  }

  if (!lead) {
    return Response.json(
      { error: "Lead not found", code: "NOT_FOUND" },
      { status: 404 }
    );
  }

  // ── 2. Guard: already converted ────────────────────────────────────────────
  if (lead.status === "sold") {
    return Response.json(
      { error: "Lead is already converted", code: "ALREADY_CONVERTED" },
      { status: 400 }
    );
  }

  // ── 3a. Convert WITH deal linking ──────────────────────────────────────────
  if (dealId !== undefined) {
    // Verify the deal exists
    const { data: deal, error: dealError } = await dealTable
      .select("id, lead_id")
      .eq("id", dealId)
      .maybeSingle();

    if (dealError) {
      return Response.json(
        { error: dealError.message, code: "DB_ERROR" },
        { status: 500 }
      );
    }

    if (!deal) {
      return Response.json(
        { error: "Deal not found", code: "DEAL_NOT_FOUND" },
        { status: 404 }
      );
    }

    // Link: set deal.lead_id → this lead
    const { error: dealUpdateError } = await dealTable
      .update({ lead_id: lead.id })
      .eq("id", dealId);

    if (dealUpdateError) {
      return Response.json(
        { error: dealUpdateError.message, code: "DB_ERROR" },
        { status: 500 }
      );
    }

    // Mark lead as sold
    const { data: updatedLead, error: leadUpdateError } = await leadTable
      .update({ status: "sold", updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();

    if (leadUpdateError) {
      return Response.json(
        { error: leadUpdateError.message, code: "DB_ERROR" },
        { status: 500 }
      );
    }

    await logSync({
      source: "manual",
      entityType: "lead",
      action: "update",
      status: "success",
      payload: { leadId: id, dealId, action: "convert_with_deal_link" },
    });

    return Response.json({ ok: true, lead: updatedLead, dealLinked: true });
  }

  // ── 3b. Convert WITHOUT deal linking — mark sold, note deal pending ────────
  const { data: updatedLead, error: leadUpdateError } = await leadTable
    .update({ status: "sold", updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();

  if (leadUpdateError) {
    return Response.json(
      { error: leadUpdateError.message, code: "DB_ERROR" },
      { status: 500 }
    );
  }

  await logSync({
    source: "manual",
    entityType: "lead",
    action: "update",
    status: "success",
    payload: {
      leadId: id,
      dealId: null,
      action: "convert_no_deal",
      note: "Lead marked sold; deal not yet created in Zoho — awaiting deal webhook.",
    },
  });

  return Response.json({ ok: true, lead: updatedLead, dealLinked: false });
}
