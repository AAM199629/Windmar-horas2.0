/**
 * GET /api/auth/me
 *
 * Returns the currently authenticated user's info.
 * Reads the session from the cookie via the SSR Supabase client.
 */

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// ─── GET handler ──────────────────────────────────────────────────────────────

export async function GET(): Promise<NextResponse> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Not authenticated", code: "UNAUTHENTICATED" },
      { status: 401 }
    );
  }

  return NextResponse.json({ id: user.id, email: user.email });
}
