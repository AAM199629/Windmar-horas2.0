"use client";

import { useState } from "react";
import { Calendar, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TimeFilter, TimeFilterPeriod } from "@/types";

// ─── Period options ───────────────────────────────────────────────────────────

const PERIODS: { value: TimeFilterPeriod; label: string }[] = [
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "3m", label: "3M" },
  { value: "6m", label: "6M" },
  { value: "ytd", label: "YTD" },
  { value: "all_time", label: "All Time" },
  { value: "custom", label: "Custom" },
];

// ─── Minimal date-range popover ───────────────────────────────────────────────

interface DateRangePickerProps {
  startDate?: string;
  endDate?: string;
  onApply: (start: string, end: string) => void;
  onClose: () => void;
}

function DateRangePicker({ startDate, endDate, onApply, onClose }: DateRangePickerProps) {
  const [start, setStart] = useState(startDate ?? "");
  const [end, setEnd] = useState(endDate ?? "");

  return (
    <div className="absolute top-full left-0 mt-2 z-50 bg-white rounded-xl shadow-xl border border-stone-200 p-4 min-w-[280px]">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold text-stone-800">Custom Date Range</span>
        <button onClick={onClose} className="text-stone-400 hover:text-stone-600">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs text-stone-500 mb-1 font-medium">From</label>
          <input
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className="w-full text-sm border border-stone-200 rounded-lg px-3 py-2 text-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400"
          />
        </div>
        <div>
          <label className="block text-xs text-stone-500 mb-1 font-medium">To</label>
          <input
            type="date"
            value={end}
            min={start}
            onChange={(e) => setEnd(e.target.value)}
            className="w-full text-sm border border-stone-200 rounded-lg px-3 py-2 text-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400"
          />
        </div>
      </div>

      <div className="flex gap-2 mt-4">
        <button
          onClick={onClose}
          className="flex-1 py-2 text-sm font-medium text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={() => {
            if (start && end) onApply(start, end);
          }}
          disabled={!start || !end}
          className="flex-1 py-2 text-sm font-medium text-white bg-amber-500 hover:bg-amber-600 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Apply
        </button>
      </div>
    </div>
  );
}

// ─── TimeFilterBar ────────────────────────────────────────────────────────────

interface TimeFilterBarProps {
  value: TimeFilter;
  onChange: (filter: TimeFilter) => void;
  className?: string;
}

export function TimeFilterBar({ value, onChange, className }: TimeFilterBarProps) {
  const [showDatePicker, setShowDatePicker] = useState(false);

  function handleSelect(period: TimeFilterPeriod) {
    if (period === "custom") {
      setShowDatePicker(true);
    } else {
      setShowDatePicker(false);
      onChange({ period });
    }
  }

  function handleCustomApply(startDate: string, endDate: string) {
    onChange({ period: "custom", startDate, endDate });
    setShowDatePicker(false);
  }

  return (
    <div className={cn("relative flex items-center gap-1.5 flex-wrap", className)}>
      {PERIODS.map(({ value: period, label }) => {
        const isActive = value.period === period;
        const isCustom = period === "custom";

        return (
          <button
            key={period}
            onClick={() => handleSelect(period)}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-150 border",
              isActive
                ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                : "bg-white text-stone-600 border-stone-200 hover:border-stone-300 hover:text-stone-800"
            )}
          >
            {isCustom && <Calendar className="h-3 w-3" />}
            {label}
            {isCustom && value.period === "custom" && value.startDate && (
              <span className="text-amber-200 text-xs">
                {value.startDate.slice(5)} – {value.endDate?.slice(5)}
              </span>
            )}
            {isCustom && <ChevronDown className="h-3 w-3 opacity-60" />}
          </button>
        );
      })}

      {/* Custom date range popover */}
      {showDatePicker && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowDatePicker(false)}
          />
          <div className="relative z-50">
            <DateRangePicker
              startDate={value.startDate}
              endDate={value.endDate}
              onApply={handleCustomApply}
              onClose={() => setShowDatePicker(false)}
            />
          </div>
        </>
      )}
    </div>
  );
}
