/**
 * Commission recalculation helper.
 *
 * Called after every successful deal upsert in the Zoho webhook handler.
 * Calculates and upserts commissions for:
 *   - Direct solar commission  (consultant)
 *   - Direct battery commission (consultant, when batteries > 0)
 *   - First-line override      (sales assist, when present)
 *
 * All errors are caught and logged — this function never throws.
 * It is designed to be self-contained and testable (supabase client is injected).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { calcSolarCommission, COMMISSION_RULES } from "@/lib/commission";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DealCommissionInput {
  systemSizeKw: number | null;
  batteryCount: number | null;
  consultantId: string | null;
  salesAssistId: string | null;
  isCancelled: boolean;
  stage: string;
  epcValue: number | null;
}

interface CommissionRow {
  deal_id: string;
  user_id: string;
  type: "solar" | "battery" | "override";
  line_level: "direct" | "first" | "second";
  amount: number;
  status: "estimated" | "chargeback";
  updated_at: string;
}

// Statuses that represent finalised payment — do NOT overwrite them.
const LOCKED_STATUSES = new Set(["paid", "partial"]);

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * Recalculate and upsert commissions for a deal after it has been saved.
 *
 * Conflict resolution key: `deal_id, user_id, type, line_level`
 *   - If the existing row has status `paid` or `partial`, only `amount` is updated.
 *   - Otherwise, status is (re-)set to the appropriate value.
 */
export async function recalcCommissions(
  dealId: string,
  deal: DealCommissionInput,
  supabase: SupabaseClient
): Promise<void> {
  try {
    // ── 1. Cancelled deal → chargeback all existing commissions ───────────────
    if (deal.isCancelled) {
      const { error } = await supabase
        .from("commissions")
        .update({ status: "chargeback", updated_at: new Date().toISOString() })
        .eq("deal_id", dealId)
        .not("status", "in", '("paid","partial")');

      if (error) {
        console.error(
          `[commissions/recalc] Failed to mark chargebacks for deal ${dealId}:`,
          error.message
        );
      }
      return;
    }

    // ── 2. Cannot calculate without system size ───────────────────────────────
    if (deal.systemSizeKw === null) {
      return;
    }

    // ── 3. Must have a consultant to record commissions against ───────────────
    if (!deal.consultantId) {
      return;
    }

    const now = new Date().toISOString();
    const kw = deal.systemSizeKw;
    const batteries = deal.batteryCount ?? 0;

    // ── 4. Build commission rows ──────────────────────────────────────────────

    const rows: CommissionRow[] = [];

    // 4a. Direct solar commission for consultant
    const solarOnlyAmount = calcSolarCommission(kw, 0);
    rows.push({
      deal_id: dealId,
      user_id: deal.consultantId,
      type: "solar",
      line_level: "direct",
      amount: solarOnlyAmount,
      status: "estimated",
      updated_at: now,
    });

    // 4b. Battery commission for consultant (if batteries present)
    if (batteries > 0) {
      const batteryAmount =
        batteries * COMMISSION_RULES.battery.flatRatePerUnit;
      rows.push({
        deal_id: dealId,
        user_id: deal.consultantId,
        type: "battery",
        line_level: "direct",
        amount: Math.round(batteryAmount * 100) / 100,
        status: "estimated",
        updated_at: now,
      });
    }

    // 4c. First-line override for sales assist ($/W × kW × 1000 × 0.10)
    if (deal.salesAssistId) {
      const overrideAmount =
        Math.round(kw * 1000 * COMMISSION_RULES.overrides.firstLine * 100) /
        100;
      rows.push({
        deal_id: dealId,
        user_id: deal.salesAssistId,
        type: "override",
        line_level: "first",
        amount: overrideAmount,
        status: "estimated",
        updated_at: now,
      });
    }

    // ── 5. Upsert each row, respecting locked statuses ────────────────────────
    for (const row of rows) {
      await upsertCommissionRow(row, supabase, dealId);
    }
  } catch (err) {
    // Never propagate — this runs inside fire-and-forget webhook processing.
    console.error(
      `[commissions/recalc] Unexpected error for deal ${dealId}:`,
      err
    );
  }
}

// ─── Private helpers ──────────────────────────────────────────────────────────

/**
 * Upserts a single commission row.
 *
 * If the existing row has a locked status (`paid` | `partial`), only the
 * `amount` and `updated_at` fields are updated — the status is preserved.
 */
async function upsertCommissionRow(
  row: CommissionRow,
  supabase: SupabaseClient,
  dealId: string
): Promise<void> {
  // Check current status before upserting so we can honour locked statuses.
  const { data: existing, error: fetchError } = await supabase
    .from("commissions")
    .select("status")
    .eq("deal_id", row.deal_id)
    .eq("user_id", row.user_id)
    .eq("type", row.type)
    .eq("line_level", row.line_level)
    .maybeSingle();

  if (fetchError) {
    console.error(
      `[commissions/recalc] Failed to fetch existing commission for deal ${dealId}:`,
      fetchError.message
    );
    return;
  }

  const isLocked =
    existing !== null && LOCKED_STATUSES.has(existing.status as string);

  const upsertPayload = isLocked
    ? // Preserve status for paid/partial commissions — only update amount.
      { ...row, status: existing!.status as CommissionRow["status"] }
    : row;

  const { error: upsertError } = await supabase
    .from("commissions")
    .upsert(upsertPayload, {
      onConflict: "deal_id,user_id,type,line_level",
    });

  if (upsertError) {
    console.error(
      `[commissions/recalc] Upsert failed for deal ${dealId} ` +
        `(${row.type}/${row.line_level}, user ${row.user_id}):`,
      upsertError.message
    );
  }
}
