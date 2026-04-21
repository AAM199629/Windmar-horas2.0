/**
 * GET   /api/roofing/quotes/[id] — Fetch a single roofing quote.
 * PATCH /api/roofing/quotes/[id] — Update mutable fields on a quote.
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";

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
type RowQueryBuilder = {
  select: (cols: string) => {
    eq: (col: string, val: string) => {
      maybeSingle: () => Promise<{ data: QuoteRow | null; error: { message: string; code?: string } | null }>;
      single: () => Promise<{ data: QuoteRow | null; error: { message: string; code?: string } | null }>;
    };
  };
  update: (payload: Record<string, unknown>) => {
    eq: (col: string, val: string) => {
      select: (cols: string) => {
        single: () => Promise<{ data: QuoteRow | null; error: { message: string; code?: string } | null }>;
      };
    };
  };
};

// ─── PATCH body schema ────────────────────────────────────────────────────────

const PatchBodySchema = z
  .object({
    status:         z.string().max(100).optional(),
    roof_type:      z.string().max(200).nullable().optional(),
    square_footage: z.number().nonnegative().nullable().optional(),
    estimated_cost: z.number().nonnegative().nullable().optional(),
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
    return NextResponse.json({ error: "Invalid quote ID", code: "INVALID_ID" }, { status: 400 });
  }

  const supabase = await createServiceClient();
  const table = supabase.from("roof_quotes") as unknown as RowQueryBuilder;

  const { data: row, error } = await table
    .select("id, customer_name, address, roof_type, square_footage, estimated_cost, consultant_id, status, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Failed to fetch roofing quote", code: "DB_ERROR" }, { status: 500 });
  }

  if (!row) {
    return NextResponse.json({ error: "Roofing quote not found", code: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json(rowToQuote(row));
}

// ─── PATCH handler ────────────────────────────────────────────────────────────

export async function PATCH(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  const { id } = await context.params;

  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid quote ID", code: "INVALID_ID" }, { status: 400 });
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
  const table = supabase.from("roof_quotes") as unknown as RowQueryBuilder;

  const { data: updated, error } = await table
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id, customer_name, address, roof_type, square_footage, estimated_cost, consultant_id, status, created_at")
    .single();

  if (error) {
    if ((error as { code?: string }).code === "PGRST116") {
      return NextResponse.json({ error: "Roofing quote not found", code: "NOT_FOUND" }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to update roofing quote", code: "DB_ERROR" }, { status: 500 });
  }

  if (!updated) {
    return NextResponse.json({ error: "Roofing quote not found", code: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json(rowToQuote(updated));
}
