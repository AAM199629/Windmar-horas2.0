/**
 * GET /api/dashboard/needs-attention
 *
 * Returns two alert buckets for the Dashboard home page:
 *   permitApproved — non-cancelled deals where permit_status = 'approved'
 *   stuckDeals     — non-cancelled deals where stage_changed_at < NOW() - 21 days
 *                    (deals with NULL stage_changed_at are excluded)
 */

import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

// ─── Response shapes ──────────────────────────────────────────────────────────

interface PermitApprovedItem {
  id: string;
  customerName: string;
  dealCode: string;
  permitStatus: string;
}

interface StuckDealItem {
  id: string;
  customerName: string;
  dealCode: string;
  stage: string;
  daysSinceChange: number;
}

interface NeedsAttention {
  permitApproved: PermitApprovedItem[];
  stuckDeals: StuckDealItem[];
}

// ─── DB row types ─────────────────────────────────────────────────────────────

interface PermitRow {
  id: string;
  customer_name: string;
  deal_code: string;
  permit_status: string | null;
}

interface StuckRow {
  id: string;
  customer_name: string;
  deal_code: string;
  stage: string;
  stage_changed_at: string | null;
}

// ─── GET handler ──────────────────────────────────────────────────────────────

export async function GET(): Promise<NextResponse> {
  const supabase = await createServiceClient();

  const now = new Date();
  // Deals stuck if stage_changed_at is older than 21 days ago
  const stuckThreshold = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() - 21,
  ));

  // ── 1. Permit-approved deals ───────────────────────────────────────────────
  const { data: permitRaw, error: permitError } = await supabase
    .from("deals")
    .select("id, customer_name, deal_code, permit_status")
    .eq("is_cancelled", false)
    .eq("permit_status", "approved");

  if (permitError) {
    console.error("[dashboard/needs-attention] permitRows error:", permitError);
    return NextResponse.json(
      { error: "Failed to fetch permit data", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  // ── 2. Stuck deals (stage_changed_at NOT NULL and older than threshold) ─────
  const { data: stuckRaw, error: stuckError } = await supabase
    .from("deals")
    .select("id, customer_name, deal_code, stage, stage_changed_at")
    .eq("is_cancelled", false)
    .not("stage_changed_at", "is", null)
    .lt("stage_changed_at", stuckThreshold.toISOString());

  if (stuckError) {
    console.error("[dashboard/needs-attention] stuckRows error:", stuckError);
    return NextResponse.json(
      { error: "Failed to fetch stuck deals", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  // ── 3. Shape the response ──────────────────────────────────────────────────
  const permitApproved: PermitApprovedItem[] = ((permitRaw ?? []) as PermitRow[]).map((row) => ({
    id:           row.id,
    customerName: row.customer_name,
    dealCode:     row.deal_code,
    permitStatus: row.permit_status ?? "approved",
  }));

  const nowMs = now.getTime();
  const stuckDeals: StuckDealItem[] = ((stuckRaw ?? []) as StuckRow[]).map((row) => {
    const changedAt       = new Date(row.stage_changed_at as string);
    const daysSinceChange = Math.floor((nowMs - changedAt.getTime()) / (1000 * 60 * 60 * 24));
    return {
      id:              row.id,
      customerName:    row.customer_name,
      dealCode:        row.deal_code,
      stage:           row.stage,
      daysSinceChange,
    };
  });

  const response: NeedsAttention = {
    permitApproved,
    stuckDeals,
  };

  return NextResponse.json(response);
}
