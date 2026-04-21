/**
 * POST /api/leaderboard/refresh
 *
 * Manually triggers a CONCURRENTLY refresh of the `leaderboard_stats`
 * materialized view by calling the `refresh_leaderboard()` Supabase RPC.
 *
 * Requires: authenticated user with role = "admin"
 *
 * Response (200):
 *   { success: true, refreshedAt: ISO string }
 *
 * Error responses:
 *   401 — not authenticated
 *   403 — not an admin
 *   500 — RPC failure
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export async function POST(_request: NextRequest): Promise<NextResponse> {
  // ── 1. Authenticate the caller ──────────────────────────────────────────────
  const authClient = await createClient();
  const {
    data: { user },
    error: authError,
  } = await authClient.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Authentication required", code: "UNAUTHENTICATED" },
      { status: 401 }
    );
  }

  // ── 2. Verify admin role ────────────────────────────────────────────────────
  // Use the service client to read the users table without being blocked by RLS
  const serviceClient = await createServiceClient();

  const { data: userData, error: userError } = await serviceClient
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (userError || !userData) {
    return NextResponse.json(
      { error: "User record not found", code: "USER_NOT_FOUND" },
      { status: 403 }
    );
  }

  if ((userData as { role: string }).role !== "admin") {
    return NextResponse.json(
      { error: "Admin role required to refresh leaderboard", code: "FORBIDDEN" },
      { status: 403 }
    );
  }

  // ── 3. Call the refresh RPC ─────────────────────────────────────────────────
  const { error: rpcError } = await serviceClient.rpc("refresh_leaderboard");

  if (rpcError) {
    console.error("[leaderboard/refresh] RPC error:", rpcError);
    return NextResponse.json(
      { error: "Failed to refresh leaderboard", code: "RPC_ERROR" },
      { status: 500 }
    );
  }

  const refreshedAt = new Date().toISOString();

  // ── 4. Log the refresh to sync_log ─────────────────────────────────────────
  type SyncLogInsert = {
    insert: (row: Record<string, unknown>) => Promise<unknown>;
  };
  await (serviceClient.from("sync_log") as unknown as SyncLogInsert).insert({
    source:       "system",
    entity_type:  "leaderboard_stats",
    action:       "update",
    status:       "success",
    payload:      JSON.parse(JSON.stringify({ trigger: "manual_refresh", admin_id: user.id })),
    processed_at: refreshedAt,
  });

  return NextResponse.json({ success: true, refreshedAt });
}
