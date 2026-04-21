"use client";

import { Download } from "lucide-react";
import { cn } from "@/lib/utils";

export function LeadsExportButton() {
  function handleExport() {
    window.location.href = "/api/leads/export";
  }

  return (
    <button
      onClick={handleExport}
      className={cn(
        "inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium",
        "border border-[#0D1654] text-[#0D1654] bg-white",
        "hover:bg-[#0D1654] hover:text-white transition-colors"
      )}
    >
      <Download className="h-4 w-4" />
      Export CSV
    </button>
  );
}
