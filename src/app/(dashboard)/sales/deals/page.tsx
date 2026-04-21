import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { DealsTable } from "@/components/deals/deals-table";

export const metadata: Metadata = { title: "Deals" };

// ─── DealsPage ────────────────────────────────────────────────────────────────

export default function DealsPage() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* ── Page header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <FileText className="h-5 w-5 text-[#E88B0C]" />
            <h1 className="text-2xl font-bold text-[#0D1654]">Deals</h1>
          </div>
          <p className="text-sm text-[#5A6070]">
            All solar deals — search, filter, and sort by stage, size, or value.
          </p>
        </div>
      </div>

      {/* ── Deals table (client component — handles data fetching + filters) ── */}
      <DealsTable />
    </div>
  );
}
