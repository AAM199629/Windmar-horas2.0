/**
 * GET   /api/roofing/claims/[id] — Fetch a single roofing claim.
 * PATCH /api/roofing/claims/[id] — Update mutable fields on a claim.
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";

// ─── Types ────────────────────────────────────────────────────────────────────

interface RoofingClaim {
  id: string;
  dealId: string | null;
  consultantId: string | null;
  customerName: string;
  address: string;
  claimType: string | null;
  insuranceCompany: string | null;
  claimNumber: string | null;
  status: string;
  amount: number | null;
  notes: string | null;
  createdAt: string;
}

interface ClaimRow {
  id: string;
  deal_id: string | null;
  consultant_id: string | null;
  customer_name: string;
  address: string;
  claim_type: string | null;
  insurance_company: string | null;
  claim_number: string | null;
  status: string;
  amount: number | null;
  notes: string | null;
  created_at: string;
}

function rowToClaim(row: ClaimRow): RoofingClaim {
  return {
    id:               row.id,
    dealId:           row.deal_id,
    consultantId:     row.consultant_id,
    customerName:     row.customer_name,
    address:          row.address,
    claimType:        row.claim_type,
    insuranceCompany: row.insurance_company,
    claimNumber:      row.claim_number,
    status:           row.status,
    amount:           row.amount,
    notes:            row.notes,
    createdAt:        row.created_at,
  };
}

// Cast-through helper for tables not yet in generated types
type RowQueryBuilder = {
  select: (cols: string) => {
    eq: (col: string, val: string) => {
      maybeSingle: () => Promise<{ data: ClaimRow | null; error: { message: string; code?: string } | null }>;
      single: () => Promise<{ data: ClaimRow | null; error: { message: string; code?: string } | null }>;
    };
  };
  update: (payload: Record<string, unknown>) => {
    eq: (col: string, val: string) => {
      select: (cols: string) => {
        single: () => Promise<{ data: ClaimRow | null; error: { message: string; code?: string } | null }>;
      };
    };
  };
};

// ─── PATCH body schema ────────────────────────────────────────────────────────

const PatchBodySchema = z
  .object({
    status:            z.string().max(100).optional(),
    claim_number:      z.string().max(200).nullable().optional(),
    insurance_company: z.string().max(200).nullable().optional(),
    claim_type:        z.string().max(200).nullable().optional(),
    amount:            z.number().nonnegative().nullable().optional(),
    notes:             z.string().nullable().optional(),
  })
  .strict()
  .refine((body) => Object.keys(body).length > 0, {
    message: "Request body must contain at least one updatable field",
  });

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

  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid claim ID", code: "INVALID_ID" }, { status: 400 });
  }

  const supabase = await createServiceClient();
  const table = supabase.from("roof_claims") as unknown as RowQueryBuilder;

  const { data: row, error } = await table
    .select("id, deal_id, consultant_id, customer_name, address, claim_type, insurance_company, claim_number, status, amount, notes, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Failed to fetch roofing claim", code: "DB_ERROR" }, { status: 500 });
  }

  if (!row) {
    return NextResponse.json({ error: "Roofing claim not found", code: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json(rowToClaim(row));
}

// ─── PATCH handler ────────────────────────────────────────────────────────────

export async function PATCH(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  const { id } = await context.params;

  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid claim ID", code: "INVALID_ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body", code: "INVALID_BODY" }, { status: 400 });
  }

  const parsed = PatchBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body", code: "INVALID_PARAMS", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = await createServiceClient();
  const table = supabase.from("roof_claims") as unknown as RowQueryBuilder;

  const { data: updated, error } = await table
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id, deal_id, consultant_id, customer_name, address, claim_type, insurance_company, claim_number, status, amount, notes, created_at")
    .single();

  if (error) {
    if ((error as { code?: string }).code === "PGRST116") {
      return NextResponse.json({ error: "Roofing claim not found", code: "NOT_FOUND" }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to update roofing claim", code: "DB_ERROR" }, { status: 500 });
  }

  if (!updated) {
    return NextResponse.json({ error: "Roofing claim not found", code: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json(rowToClaim(updated));
}
