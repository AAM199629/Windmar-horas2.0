import type { Metadata } from "next";
import { Shield } from "lucide-react";
import { ClaimsTable } from "@/components/roofing/claims-table";

export const metadata: Metadata = { title: "Roof Claims" };

export default function RoofClaimsPage() {
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#0D1654]/10 shrink-0">
          <Shield className="h-5 w-5 text-[#0D1654]" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#0D1654]">Roof Claims</h1>
          <p className="text-sm text-[#5A6070]">
            Track and manage roofing insurance claims
          </p>
        </div>
      </div>

      {/* Claims table */}
      <ClaimsTable />
    </div>
  );
}
