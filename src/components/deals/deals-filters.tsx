"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Search, X, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DealStage } from "@/types";

// ─── Constants ────────────────────────────────────────────────────────────────

const STAGE_OPTIONS: { value: DealStage | "all"; label: string }[] = [
  { value: "all",                    label: "All Stages" },
  { value: "signed",                 label: "Signed" },
  { value: "pre_engineering",        label: "Pre-Engineering" },
  { value: "engineering_complete",   label: "Engineering" },
  { value: "ntp_submitted",          label: "NTP Submitted" },
  { value: "ntp_approved",           label: "NTP Approved" },
  { value: "permit_submitted",       label: "Permit Submitted" },
  { value: "permit_approved",        label: "Permit Approved" },
  { value: "installation_scheduled", label: "Install Scheduled" },
  { value: "installed",              label: "Installed" },
  { value: "inspection_passed",      label: "Inspection ✓" },
  { value: "pto_submitted",          label: "PTO Submitted" },
  { value: "pto_approved",           label: "PTO Approved" },
  { value: "cancelled",              label: "Cancelled" },
];

const PERIOD_OPTIONS: { value: string; label: string }[] = [
  { value: "all_time",   label: "All Time" },
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "3m",         label: "3 Months" },
  { value: "6m",         label: "6 Months" },
  { value: "ytd",        label: "YTD" },
];

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DealsFilters {
  search: string;
  stage: DealStage | "all";
  period: string;
}

interface DealsFiltersProps {
  value: DealsFilters;
  onChange: (filters: DealsFilters) => void;
  totalCount?: number;
  className?: string;
}

// ─── StageDropdown ────────────────────────────────────────────────────────────

interface DropdownProps {
  value: string;
  options: { value: string; label: string }[];
  onChange: (val: string) => void;
  placeholder?: string;
}

function FilterDropdown({ value, options, onChange, placeholder }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selectedLabel = options.find((o) => o.value === value)?.label ?? placeholder ?? value;

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={cn(
          "inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-sm font-medium transition-colors",
          "bg-white border-[#e8ecf4] text-[#0D1654] hover:border-[#0D1654]/30",
          open && "border-[#0D1654]/40 ring-1 ring-[#0D1654]/10"
        )}
      >
        <span className="truncate max-w-[140px]">{selectedLabel}</span>
        <ChevronDown
          className={cn("h-3.5 w-3.5 text-[#5A6070] shrink-0 transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 z-50 min-w-[180px] bg-white rounded-lg shadow-lg border border-[#e8ecf4] py-1 max-h-72 overflow-y-auto">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className={cn(
                "w-full text-left px-3 py-2 text-sm transition-colors",
                opt.value === value
                  ? "bg-[#0D1654] text-white font-medium"
                  : "text-[#0D1654] hover:bg-[#F4F6FB]"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── DealsFilters ─────────────────────────────────────────────────────────────

export function DealsFilters({ value, onChange, totalCount, className }: DealsFiltersProps) {
  // Debounced search
  const [localSearch, setLocalSearch] = useState(value.search);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync local search if parent resets it
  useEffect(() => {
    setLocalSearch(value.search);
  }, [value.search]);

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      setLocalSearch(raw);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        onChange({ ...value, search: raw });
      }, 300);
    },
    [value, onChange]
  );

  function clearSearch() {
    setLocalSearch("");
    onChange({ ...value, search: "" });
  }

  const hasActiveFilters =
    value.search.trim().length > 0 ||
    value.stage !== "all" ||
    value.period !== "all_time";

  function clearAll() {
    setLocalSearch("");
    onChange({ search: "", stage: "all", period: "all_time" });
  }

  return (
    <div className={cn("flex flex-col sm:flex-row sm:items-center gap-3", className)}>
      {/* Search */}
      <div className="relative flex-1 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6070]/60 pointer-events-none" />
        <input
          type="text"
          value={localSearch}
          onChange={handleSearchChange}
          placeholder="Search deals, customers..."
          className={cn(
            "w-full h-9 pl-9 pr-8 rounded-lg border border-[#e8ecf4] bg-white text-sm text-[#0D1654]",
            "placeholder:text-[#5A6070]/50 focus:outline-none focus:ring-2 focus:ring-[#0D1654]/10 focus:border-[#0D1654]/40",
            "transition-colors"
          )}
        />
        {localSearch && (
          <button
            type="button"
            onClick={clearSearch}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5A6070]/60 hover:text-[#5A6070]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Stage filter */}
      <FilterDropdown
        value={value.stage}
        options={STAGE_OPTIONS}
        onChange={(v) => onChange({ ...value, stage: v as DealStage | "all" })}
      />

      {/* Period filter */}
      <FilterDropdown
        value={value.period}
        options={PERIOD_OPTIONS}
        onChange={(v) => onChange({ ...value, period: v })}
      />

      {/* Clear filters */}
      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearAll}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-medium text-[#5A6070] hover:text-[#0D1654] hover:bg-[#F4F6FB] transition-colors border border-transparent"
        >
          <X className="h-3.5 w-3.5" />
          Clear
        </button>
      )}

      {/* Total count — pushed right on larger screens */}
      {typeof totalCount === "number" && (
        <span className="ml-auto text-sm text-[#5A6070]/70 hidden sm:block shrink-0">
          {totalCount.toLocaleString()} deal{totalCount !== 1 ? "s" : ""}
        </span>
      )}
    </div>
  );
}
