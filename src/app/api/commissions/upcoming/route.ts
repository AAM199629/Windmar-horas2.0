/**
 * GET /api/commissions/upcoming
 *
 * Returns upcoming commission payments (status = 'estimated' or 'partial'),
 * ordered by payment_date ASC NULLS LAST, then created_at ASC.
 *
 * Query params:
 *   userId — filter to a specific user UUID (optional)
 *   limit  — max results (default 10, max 50)
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import type { CommissionStatus, CommissionType } from "@/types";

// ─── Zod schema ───────────────────────────────────────────────────────────────

const QuerySchema = z.object({
  userId: z.string().uuid().optional(),
  limit:  z.coerce.number().int().min(1).max(50).default(10),
});

// ─── DB row type ──────────────────────────────────────────────────────────────

interface UpcomingCommissionRow {
  id:           string;
  deal_id:      string;
  type:         string;
  amount:       number;
  paid_amount:  number;
  status:       string;
  payment_date: string | null;
  created_at:   string;
  deal: {
    deal_code:     string;
    customer_name: string;
  } | null;
}

// ─── Response item shape ──────────────────────────────────────────────────────

interface UpcomingCommission {
  id:              string;
  dealId:          string;
  dealCode:        string;
  customerName:    string;
  type:            CommissionType;
  amount:          number;
  paidAmount:      number;
  remainingAmount: number;
  status:          CommissionStatus;
  paymentDate:     string | null;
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

  const { userId, limit } = parsed.data;

  const supabase = await createServiceClient();

  let query = supabase
    .from("commissions")
    .select("id, deal_id, type, amount, paid_amount, status, payment_date, created_at, deal:deals!deal_id(deal_code, customer_name)")
    .in("status", ["estimated", "partial"])
    // Supabase doesn't support NULLS LAST on order directly, so we do two-step sort:
    // first by payment_date ascending (nulls last), then created_at ascending.
    // Supabase order nullsFirst defaults to false for asc, placing NULLs last.
    .order("payment_date", { ascending: true, nullsFirst: false })
    .order("created_at",   { ascending: true })
    .limit(limit);

  if (userId) {
    query = query.eq("user_id", userId);
  }

  const { data: rows, error: queryError } = await query;

  if (queryError) {
    console.error("[commissions/upcoming] query error:", queryError);
    return NextResponse.json(
      { error: "Failed to fetch upcoming commissions", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  const upcoming: UpcomingCommission[] = (rows as UpcomingCommissionRow[]).map((row) => {
    const amount      = Number(row.amount);
    const paidAmount  = Number(row.paid_amount);

    return {
      id:              row.id,
      dealId:          row.deal_id,
      dealCode:        row.deal?.deal_code     ?? "",
      customerName:    row.deal?.customer_name ?? "",
      type:            row.type        as CommissionType,
      amount:          Math.round(amount * 100) / 100,
      paidAmount:      Math.round(paidAmount * 100) / 100,
      remainingAmount: Math.round((amount - paidAmount) * 100) / 100,
      status:          row.status      as CommissionStatus,
      paymentDate:     row.payment_date,
    };
  });

  return NextResponse.json(upcoming);
}
