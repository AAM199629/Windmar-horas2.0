/**
 * GET /api/dashboard/upcoming-installs
 *
 * Returns the next 10 upcoming installs — non-cancelled deals that have an
 * install_date set — sorted by install_date ASC.
 */

import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

// ─── Response shape ───────────────────────────────────────────────────────────

interface UpcomingInstall {
  id: string;
  customerName: string;
  address: string;
  installDate: string | null;
  dealCode: string;
}

// ─── DB row type ──────────────────────────────────────────────────────────────

interface InstallRow {
  id: string;
  customer_name: string;
  address: string;
  install_date: string | null;
  deal_code: string;
}

// ─── GET handler ──────────────────────────────────────────────────────────────

export async function GET(): Promise<NextResponse> {
  const supabase = await createServiceClient();

  const { data, error } = await supabase
    .from("deals")
    .select("id, customer_name, address, install_date, deal_code")
    .eq("is_cancelled", false)
    .not("install_date", "is", null)
    .order("install_date", { ascending: true })
    .limit(10);

  if (error) {
    console.error("[dashboard/upcoming-installs] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch upcoming installs", code: "DB_ERROR" },
      { status: 500 }
    );
  }

  const rows = (data ?? []) as InstallRow[];

  const installs: UpcomingInstall[] = rows.map((row) => ({
    id:           row.id,
    customerName: row.customer_name,
    address:      row.address,
    installDate:  row.install_date,
    dealCode:     row.deal_code,
  }));

  return NextResponse.json(installs);
}
