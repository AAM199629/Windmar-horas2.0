/**
 * GET /api/search?q=<query>
 *
 * Global search across deals, leads, and users.
 * Requires `q` param of at least 2 characters.
 * Returns up to 5 results per category.
 */

import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

// ─── Response types ───────────────────────────────────────────────────────────

interface SearchDeal {
  id: string;
  dealCode: string;
  customerName: string;
  stage: string;
  systemSizeKw: number | null;
  consultant: { name: string } | null;
}

interface SearchLead {
  id: string;
  dealCode: string;
  customerName: string;
  status: string;
  consultant: { name: string } | null;
}

interface SearchUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface SearchResponse {
  deals: SearchDeal[];
  leads: SearchLead[];
  users: SearchUser[];
  query: string;
}

// ─── DB row shapes ─────────────────────────────────────────────────────────────

interface DealSearchRow {
  id: string;
  deal_code: string;
  customer_name: string;
  stage: string;
  system_size_kw: number | null;
  consultant: { name: string } | null;
}

interface LeadSearchRow {
  id: string;
  deal_code: string;
  customer_name: string;
  status: string;
  consultant: { name: string } | null;
}

interface UserSearchRow {
  id: string;
  name: string;
  email: string;
  role: string;
}

// ─── GET handler ───────────────────────────────────────────────────────────────

export async function GET(request: NextRequest): Promise<NextResponse> {
  const q = request.nextUrl.searchParams.get("q") ?? "";

  if (q.trim().length < 2) {
    return NextResponse.json(
      { error: "Query must be at least 2 characters", code: "QUERY_TOO_SHORT" },
      { status: 400 }
    );
  }

  const term = `%${q.trim()}%`;
  const supabase = await createServiceClient();

  const [dealsResult, leadsResult, usersResult] = await Promise.all([
    // Deals: search customer_name, deal_code, address
    supabase
      .from("deals")
      .select(
        "id, deal_code, customer_name, stage, system_size_kw, consultant:users!consultant_id(name)"
      )
      .or(
        `customer_name.ilike.${term},deal_code.ilike.${term},address.ilike.${term}`
      )
      .limit(5),

    // Leads: search customer_name, deal_code, address, phone
    supabase
      .from("leads")
      .select(
        "id, deal_code, customer_name, status, consultant:users!consultant_id(name)"
      )
      .or(
        `customer_name.ilike.${term},deal_code.ilike.${term},address.ilike.${term},phone.ilike.${term}`
      )
      .limit(5),

    // Users: search name, email
    supabase
      .from("users")
      .select("id, name, email, role")
      .or(`name.ilike.${term},email.ilike.${term}`)
      .limit(5),
  ]);

  if (dealsResult.error) {
    console.error("[search] deals query error:", dealsResult.error);
    return NextResponse.json(
      { error: "Failed to search deals", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  if (leadsResult.error) {
    console.error("[search] leads query error:", leadsResult.error);
    return NextResponse.json(
      { error: "Failed to search leads", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  if (usersResult.error) {
    console.error("[search] users query error:", usersResult.error);
    return NextResponse.json(
      { error: "Failed to search users", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  const deals: SearchDeal[] = (dealsResult.data as DealSearchRow[]).map(
    (row) => ({
      id: row.id,
      dealCode: row.deal_code,
      customerName: row.customer_name,
      stage: row.stage,
      systemSizeKw: row.system_size_kw,
      consultant: row.consultant ? { name: row.consultant.name } : null,
    })
  );

  const leads: SearchLead[] = (leadsResult.data as LeadSearchRow[]).map(
    (row) => ({
      id: row.id,
      dealCode: row.deal_code,
      customerName: row.customer_name,
      status: row.status,
      consultant: row.consultant ? { name: row.consultant.name } : null,
    })
  );

  const users: SearchUser[] = (usersResult.data as UserSearchRow[]).map(
    (row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
    })
  );

  const response: SearchResponse = { deals, leads, users, query: q.trim() };
  return NextResponse.json(response);
}
