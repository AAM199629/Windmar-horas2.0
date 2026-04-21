import type { Metadata } from "next";
import { DollarSign } from "lucide-react";
import { CommissionsSummary } from "@/components/commissions/commissions-summary";
import { CommissionsTable } from "@/components/commissions/commissions-table";
import { UpcomingPayments } from "@/components/commissions/upcoming-payments";

export const metadata: Metadata = { title: "Commissions" };

// ─── CommissionsPage ──────────────────────────────────────────────────────────

export default function CommissionsPage() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* ── Page header ──────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-[#22C55E]/15 flex items-center justify-center shrink-0">
          <DollarSign className="h-5 w-5 text-[#22C55E]" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#0D1654] leading-none">
            Commissions
          </h1>
          <p className="text-sm text-[#5A6070] mt-0.5">
            Track earnings, payments, and chargebacks
          </p>
        </div>
      </div>

      {/* ── Summary KPI cards + net stat ─────────────────────────────────────── */}
      <CommissionsSummary />

      {/* ── Bottom grid: table + upcoming payments ────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-4 items-start">
        <CommissionsTable />
        <UpcomingPayments />
      </div>
    </div>
  );
}
