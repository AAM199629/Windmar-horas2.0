import type { Metadata } from "next";
import { Zap } from "lucide-react";
import { ClosingHubTabs } from "@/components/sales/closing-hub-tabs";

export const metadata: Metadata = { title: "Closing Hub" };

export default function ClosingHubPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-[#E88B0C]/10">
          <Zap className="h-5 w-5 text-[#E88B0C]" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#0D1654]">Closing Hub</h1>
          <p className="text-sm text-[#5A6070]">Contracts, checklists, calculators, and sales tools</p>
        </div>
      </div>
      <ClosingHubTabs />
    </div>
  );
}
