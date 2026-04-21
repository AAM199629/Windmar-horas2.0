"use client";

import { useState, useEffect } from "react";
import { Search, User, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Filter state ─────────────────────────────────────────────────────────────

export interface PipelineFiltersState {
  search: string;
  consultant: string;
}

interface PipelineFiltersProps {
  value: PipelineFiltersState;
  onChange: (next: PipelineFiltersState) => void;
  totalDeals: number;
}

// ─── PipelineFilters ──────────────────────────────────────────────────────────

export function PipelineFilters({ value, onChange, totalDeals }: PipelineFiltersProps) {
  // Local search state — debounced before propagating
  const [localSearch, setLocalSearch] = useState(value.search);
  const [localConsultant, setLocalConsultant] = useState(value.consultant);

  // Debounce search input — 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== value.search) {
        onChange({ ...value, search: localSearch });
      }
    }, 300);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localSearch]);

  // Debounce consultant input — 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localConsultant !== value.consultant) {
        onChange({ ...value, consultant: localConsultant });
      }
    }, 300);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localConsultant]);

  // Sync local state when parent resets
  useEffect(() => {
    setLocalSearch(value.search);
    setLocalConsultant(value.consultant);
  }, [value.search, value.consultant]);

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5A6070]/60 pointer-events-none" />
        <input
          type="text"
          placeholder="Search deals, customers…"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          className={cn(
            "h-8 pl-8 pr-3 text-xs rounded-md border border-[#e8ecf4] bg-white",
            "text-[#0D1654] placeholder:text-[#5A6070]/50",
            "focus:outline-none focus:ring-2 focus:ring-[#0D1654]/15 focus:border-[#0D1654]/30",
            "w-52 transition-shadow"
          )}
        />
      </div>

      {/* Consultant filter */}
      <div className="relative">
        <User className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5A6070]/60 pointer-events-none" />
        <input
          type="text"
          placeholder="Filter by consultant…"
          value={localConsultant}
          onChange={(e) => setLocalConsultant(e.target.value)}
          className={cn(
            "h-8 pl-8 pr-3 text-xs rounded-md border border-[#e8ecf4] bg-white",
            "text-[#0D1654] placeholder:text-[#5A6070]/50",
            "focus:outline-none focus:ring-2 focus:ring-[#0D1654]/15 focus:border-[#0D1654]/30",
            "w-44 transition-shadow"
          )}
        />
      </div>

      {/* Deal count summary */}
      <div className="flex items-center gap-1.5 ml-auto">
        <LayoutGrid className="h-3.5 w-3.5 text-[#5A6070]/60" />
        <span className="text-xs text-[#5A6070]">
          <span className="font-semibold text-[#0D1654]">{totalDeals}</span>
          {" "}deal{totalDeals !== 1 ? "s" : ""} across 12 stages
        </span>
      </div>
    </div>
  );
}
