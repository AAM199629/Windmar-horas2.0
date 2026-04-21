/**
 * GET  /api/roofing/claims — Paginated list of roofing claims.
 * POST /api/roofing/claims — Create a new roofing claim.
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import type { PaginatedResponse } from "@/types";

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

// DB row shape returned from SELECT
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

// ─── Query-param validation ───────────────────────────────────────────────────

const QuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : 1))
    .pipe(z.number().int().positive()),
  pageSize: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : 20))
    .pipe(z.number().int().min(1).max(100)),
  status: z.string().optional(),
  search: z.string().optional(),
});

// ─── GET handler ──────────────────────────────────────────────────────────────

export async function GET(request: NextRequest): Promise<Response> {
  const { searchParams } = new URL(request.url);

  const queryResult = QuerySchema.safeParse(Object.fromEntries(searchParams));
  if (!queryResult.success) {
    return NextResponse.json(
      { error: `Invalid query parameters: ${queryResult.error.message}`, code: "INVALID_QUERY_PARAMS" },
      { status: 400 }
    );
  }

  const { page, pageSize, status, search } = queryResult.data;

  try {
    const supabase = await createServiceClient();

    // Cast through unknown — Database type stubs resolve to `never` for
    // roof_claims until `supabase gen types` is run against the real project.
    type QB = {
      select: (cols: string, opts?: { count: string }) => QB;
      order: (col: string, opts: { ascending: boolean }) => QB;
      range: (from: number, to: number) => QB;
      eq: (col: string, val: string) => QB;
      or: (filter: string) => QB;
      then: (resolve: (result: { data: ClaimRow[] | null; count: number | null; error: { message: string; code?: string } | null }) => void) => Promise<void>;
    };
    const qb = supabase.from("roof_claims") as unknown as QB;

    let query = qb
      .select("id, deal_id, consultant_id, customer_name, address, claim_type, insurance_company, claim_number, status, amount, notes, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (status) query = query.eq("status", status);
    if (search) query = query.or(`customer_name.ilike.%${search}%,address.ilike.%${search}%,claim_number.ilike.%${search}%`);

    const result = await new Promise<{ data: ClaimRow[] | null; count: number | null; error: { message: string; code?: string } | null }>(
      (resolve) => { query.then(resolve); }
    );

    if (result.error) throw result.error;

    const claims = (result.data ?? []).map(rowToClaim);
    const total = result.count ?? 0;
    const response: PaginatedResponse<RoofingClaim> = {
      data: claims,
      count: total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };

    return NextResponse.json(response);
  } catch {
    const stub: PaginatedResponse<RoofingClaim> = { data: [], count: 0, page, pageSize, totalPages: 0 };
    return NextResponse.json(stub);
  }
}

// ─── POST body schema ─────────────────────────────────────────────────────────

const PostBodySchema = z.object({
  dealId:           z.string().optional(),
  consultantId:     z.string().optional(),
  customerName:     z.string().min(1).max(300),
  address:          z.string().min(1).max(500),
  claimType:        z.string().max(200).optional(),
  insuranceCompany: z.string().max(200).optional(),
  claimNumber:      z.string().max(200).optional(),
  amount:           z.number().nonnegative().optional(),
  notes:            z.string().optional(),
});

// ─── POST handler ─────────────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body", code: "INVALID_BODY" }, { status: 400 });
  }

  const parsed = PostBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body", code: "INVALID_PARAMS", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { dealId, consultantId, customerName, address, claimType, insuranceCompany, claimNumber, amount, notes } = parsed.data;

  const supabase = await createServiceClient();

  type InsertBuilder = {
    insert: (payload: Record<string, unknown>) => {
      select: (cols: string) => {
        single: () => Promise<{ data: ClaimRow | null; error: { message: string; code?: string } | null }>;
      };
    };
  };

  const { data: created, error: insertError } = await (supabase.from("roof_claims") as unknown as InsertBuilder)
    .insert({
      deal_id:           dealId ?? null,
      consultant_id:     consultantId ?? null,
      customer_name:     customerName,
      address,
      claim_type:        claimType ?? null,
      insurance_company: insuranceCompany ?? null,
      claim_number:      claimNumber ?? null,
      amount:            amount ?? null,
      notes:             notes ?? null,
      status:            "open",
    })
    .select("id, deal_id, consultant_id, customer_name, address, claim_type, insurance_company, claim_number, status, amount, notes, created_at")
    .single();

  if (insertError || !created) {
    console.error("[roofing/claims] POST insert error:", insertError);
    return NextResponse.json(
      { error: "Failed to create roofing claim", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  return NextResponse.json(rowToClaim(created), { status: 201 });
}
