/**
 * GET  /api/roofing/quotes — Paginated list of roofing quotes.
 * POST /api/roofing/quotes — Create a new roofing quote.
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import type { PaginatedResponse } from "@/types";

// ─── Types ────────────────────────────────────────────────────────────────────

interface RoofingQuote {
  id: string;
  customerName: string;
  address: string;
  roofType: string | null;
  squareFootage: number | null;
  estimatedCost: number | null;
  consultantId: string | null;
  status: string;
  createdAt: string;
}

interface QuoteRow {
  id: string;
  customer_name: string;
  address: string;
  roof_type: string | null;
  square_footage: number | null;
  estimated_cost: number | null;
  consultant_id: string | null;
  status: string;
  created_at: string;
}

function rowToQuote(row: QuoteRow): RoofingQuote {
  return {
    id:            row.id,
    customerName:  row.customer_name,
    address:       row.address,
    roofType:      row.roof_type,
    squareFootage: row.square_footage,
    estimatedCost: row.estimated_cost,
    consultantId:  row.consultant_id,
    status:        row.status,
    createdAt:     row.created_at,
  };
}

// Cast-through helper for tables not yet in generated types
type QB = {
  select: (cols: string, opts?: { count: string }) => QB;
  order: (col: string, opts: { ascending: boolean }) => QB;
  range: (from: number, to: number) => QB;
  eq: (col: string, val: string) => QB;
  or: (filter: string) => QB;
  then: (resolve: (result: { data: QuoteRow[] | null; count: number | null; error: { message: string; code?: string } | null }) => void) => Promise<void>;
};

type InsertBuilder = {
  insert: (payload: Record<string, unknown>) => {
    select: (cols: string) => {
      single: () => Promise<{ data: QuoteRow | null; error: { message: string; code?: string } | null }>;
    };
  };
};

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
    const qb = supabase.from("roof_quotes") as unknown as QB;

    let query = qb
      .select("id, customer_name, address, roof_type, square_footage, estimated_cost, consultant_id, status, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (status) query = query.eq("status", status);
    if (search) query = query.or(`customer_name.ilike.%${search}%,address.ilike.%${search}%`);

    const result = await new Promise<{ data: QuoteRow[] | null; count: number | null; error: { message: string; code?: string } | null }>(
      (resolve) => { query.then(resolve); }
    );

    if (result.error) throw result.error;

    const quotes = (result.data ?? []).map(rowToQuote);
    const total = result.count ?? 0;
    const response: PaginatedResponse<RoofingQuote> = {
      data: quotes,
      count: total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };

    return NextResponse.json(response);
  } catch {
    const stub: PaginatedResponse<RoofingQuote> = { data: [], count: 0, page, pageSize, totalPages: 0 };
    return NextResponse.json(stub);
  }
}

// ─── POST body schema ─────────────────────────────────────────────────────────

const PostBodySchema = z.object({
  customerName:  z.string().min(1).max(300),
  address:       z.string().min(1).max(500),
  roofType:      z.string().max(200).optional(),
  squareFootage: z.number().nonnegative().optional(),
  estimatedCost: z.number().nonnegative().optional(),
  consultantId:  z.string().optional(),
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

  const { customerName, address, roofType, squareFootage, estimatedCost, consultantId } = parsed.data;

  const supabase = await createServiceClient();
  const table = supabase.from("roof_quotes") as unknown as InsertBuilder;

  const { data: created, error: insertError } = await table
    .insert({
      customer_name:  customerName,
      address,
      roof_type:      roofType ?? null,
      square_footage: squareFootage ?? null,
      estimated_cost: estimatedCost ?? null,
      consultant_id:  consultantId ?? null,
      status:         "draft",
    })
    .select("id, customer_name, address, roof_type, square_footage, estimated_cost, consultant_id, status, created_at")
    .single();

  if (insertError || !created) {
    console.error("[roofing/quotes] POST insert error:", insertError);
    return NextResponse.json(
      { error: "Failed to create roofing quote", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  return NextResponse.json(rowToQuote(created), { status: 201 });
}
