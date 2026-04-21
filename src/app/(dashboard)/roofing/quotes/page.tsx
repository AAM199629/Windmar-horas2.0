import type { Metadata } from "next";
import { Calculator } from "lucide-react";
import { QuotesTable } from "@/components/roofing/quotes-table";
import { RoofCalculator } from "@/components/roofing/roof-calculator";

export const metadata: Metadata = { title: "Roof Quotes" };

export default function RoofQuotesPage() {
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#0D1654]/10 shrink-0">
          <Calculator className="h-5 w-5 text-[#0D1654]" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#0D1654]">Roof Quotes</h1>
          <p className="text-sm text-[#5A6070]">
            Manage roofing quotes and estimate replacement costs
          </p>
        </div>
      </div>

      {/* Quotes table */}
      <QuotesTable />

      {/* Roof cost estimator */}
      <RoofCalculator />
    </div>
  );
}
