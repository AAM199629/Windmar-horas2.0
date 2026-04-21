/**
 * POST /api/auth/logout
 *
 * Signs the current user out of Supabase Auth.
 * Clears the session cookie via the SSR client.
 */

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// ─── POST handler ─────────────────────────────────────────────────────────────

export async function POST(): Promise<NextResponse> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
