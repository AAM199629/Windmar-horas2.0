"use client";

import { cn } from "@/lib/utils";
import type { LeadStatus } from "@/types";

// ─── Types ────────────────────────────────────────────────────────────────────

interface LeadFiltersProps {
  activeStatus: string;
  onStatusChange: (s: string) => void;
}

// ─── Pills config ─────────────────────────────────────────────────────────────

const PILLS: { value: string; label: string }[] = [
  { value: "all",             label: "All" },
  { value: "new",             label: "New" },
  { value: "appointment_set", label: "Appt Set" },
  { value: "sat_down",        label: "Sat Down" },
  { value: "proposal",        label: "Proposal" },
  { value: "credit_fail",     label: "Credit Fail" },
  { value: "sold",            label: "Sold" },
  { value: "dq_lost",         label: "DQ / Lost" },
];

// ─── Component ────────────────────────────────────────────────────────────────

export function LeadFilters({ activeStatus, onStatusChange }: LeadFiltersProps) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-hide">
      {PILLS.map(({ value, label }) => {
        const isActive = activeStatus === value;
        return (
          <button
            key={value}
            onClick={() => onStatusChange(value)}
            className={cn(
              "inline-flex items-center h-7 px-3 rounded-full text-xs font-medium whitespace-nowrap border transition-colors shrink-0",
              isActive
                ? "bg-[#E88B0C] border-[#E88B0C] text-white"
                : "bg-white border-[#e8ecf4] text-[#5A6070] hover:border-[#5A6070]/50 hover:text-[#0D1654]"
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
