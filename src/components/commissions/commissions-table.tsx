"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type ColumnDef,
} from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
} from "lucide-react";
import Link from "next/link";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import type { Commission, CommissionStatus, CommissionType, PaginatedResponse } from "@/types";

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_OPTIONS: { value: CommissionStatus | "all"; label: string }[] = [
  { value: "all",        label: "All Statuses" },
  { value: "estimated",  label: "Estimated" },
  { value: "partial",    label: "Partial" },
  { value: "paid",       label: "Paid" },
  { value: "chargeback", label: "Chargeback" },
];

const TYPE_OPTIONS: { value: CommissionType | "all"; label: string }[] = [
  { value: "all",      label: "All Types" },
  { value: "solar",    label: "Solar" },
  { value: "battery",  label: "Battery" },
  { value: "roofing",  label: "Roofing" },
  { value: "override", label: "Override" },
  { value: "bonus",    label: "Bonus" },
];

const PERIOD_OPTIONS: { value: string; label: string }[] = [
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "3m",         label: "3 Months" },
  { value: "6m",         label: "6 Months" },
  { value: "ytd",        label: "YTD" },
  { value: "all_time",   label: "All Time" },
];

// ─── Type badge ───────────────────────────────────────────────────────────────

const TYPE_BADGE_STYLES: Record<CommissionType, string> = {
  solar:    "bg-blue-50 text-blue-700 border-blue-200",
  battery:  "bg-[#E88B0C]/10 text-[#E88B0C] border-[#E88B0C]/30",
  roofing:  "bg-green-50 text-green-700 border-green-200",
  override: "bg-purple-50 text-purple-700 border-purple-200",
  bonus:    "bg-[#F5A623]/15 text-[#D4860A] border-[#F5A623]/40",
};

const TYPE_LABELS: Record<CommissionType, string> = {
  solar:    "Solar",
  battery:  "Battery",
  roofing:  "Roofing",
  override: "Override",
  bonus:    "Bonus",
};

function TypeBadge({ type }: { type: CommissionType }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold",
        TYPE_BADGE_STYLES[type]
      )}
    >
      {TYPE_LABELS[type]}
    </span>
  );
}

// ─── Status badge ─────────────────────────────────────────────────────────────

const STATUS_BADGE_STYLES: Record<CommissionStatus, string> = {
  estimated:  "bg-[#F4F6FB] text-[#5A6070] border-[#e8ecf4]",
  partial:    "bg-[#E88B0C]/10 text-[#E88B0C] border-[#E88B0C]/30",
  paid:       "bg-green-50 text-green-700 border-green-200",
  chargeback: "bg-red-50 text-red-600 border-red-200",
};

const STATUS_LABELS: Record<CommissionStatus, string> = {
  estimated:  "Estimated",
  partial:    "Partial",
  paid:       "Paid",
  chargeback: "Chargeback",
};

function StatusBadge({ status }: { status: CommissionStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold",
        STATUS_BADGE_STYLES[status]
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

// ─── Line level label ─────────────────────────────────────────────────────────

const LINE_LEVEL_LABELS: Record<"direct" | "first" | "second", string> = {
  direct: "Direct",
  first:  "1st Line",
  second: "2nd Line",
};

// ─── Fetch ────────────────────────────────────────────────────────────────────

interface FetchCommissionsParams {
  page: number;
  pageSize: number;
  status: string;
  type: string;
  period: string;
}

async function fetchCommissions(
  params: FetchCommissionsParams
): Promise<PaginatedResponse<Commission>> {
  const qs = new URLSearchParams({
    page:     String(params.page),
    pageSize: String(params.pageSize),
    period:   params.period,
  });
  if (params.status && params.status !== "all") qs.set("status", params.status);
  if (params.type && params.type !== "all")     qs.set("type", params.type);

  const res = await fetch(`/api/commissions?${qs.toString()}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? "Failed to fetch commissions");
  }
  return res.json() as Promise<PaginatedResponse<Commission>>;
}

// ─── Column definitions ───────────────────────────────────────────────────────

const COLUMNS: ColumnDef<Commission>[] = [
  {
    id:          "dealCode",
    header:      "Deal #",
    cell:        ({ row }) => {
      const deal = row.original.deal;
      if (!deal) return <span className="text-xs text-[#5A6070]/50">—</span>;
      return (
        <Link
          href={`/sales/deals/${deal.id}`}
          className="font-mono text-xs font-semibold text-[#E88B0C] tracking-wide hover:underline"
          prefetch={false}
        >
          {deal.dealCode}
        </Link>
      );
    },
  },
  {
    id:          "customerName",
    header:      "Customer",
    cell:        ({ row }) => {
      const name = row.original.deal?.customerName;
      return name ? (
        <span className="text-sm font-semibold text-[#0D1654]">{name}</span>
      ) : (
        <span className="text-xs text-[#5A6070]/50">—</span>
      );
    },
  },
  {
    id:          "type",
    header:      "Type",
    cell:        ({ row }) => <TypeBadge type={row.original.type} />,
  },
  {
    id:          "lineLevel",
    header:      "Line Level",
    cell:        ({ row }) => (
      <span className="text-xs text-[#5A6070] font-medium">
        {LINE_LEVEL_LABELS[row.original.lineLevel]}
      </span>
    ),
  },
  {
    id:          "amount",
    header:      "Amount",
    cell:        ({ row }) => (
      <span className="text-sm font-semibold text-[#0D1654]">
        {formatCurrency(row.original.amount)}
      </span>
    ),
  },
  {
    id:          "paid",
    header:      "Paid",
    cell:        ({ row }) => (
      <span className="text-sm text-[#0D1654]">
        {formatCurrency(row.original.paidAmount)}
      </span>
    ),
  },
  {
    id:          "remaining",
    header:      "Remaining",
    cell:        ({ row }) => {
      const remaining = row.original.amount - row.original.paidAmount;
      const isPositive = remaining > 0;
      return (
        <span className={cn("text-sm font-medium", isPositive ? "text-[#EF4444]" : "text-[#5A6070]/60")}>
          {formatCurrency(remaining)}
        </span>
      );
    },
  },
  {
    id:          "status",
    header:      "Status",
    cell:        ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    id:          "paymentDate",
    header:      "Payment Date",
    cell:        ({ row }) => (
      <span className="text-xs text-[#5A6070]">
        {row.original.paymentDate ? formatDate(row.original.paymentDate) : "—"}
      </span>
    ),
  },
];

// ─── Filter Dropdown ──────────────────────────────────────────────────────────

interface FilterDropdownProps {
  value: string;
  options: { value: string; label: string }[];
  onChange: (val: string) => void;
}

function FilterDropdown({ value, options, onChange }: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selectedLabel = options.find((o) => o.value === value)?.label ?? value;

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
          className={cn(
            "h-3.5 w-3.5 text-[#5A6070] shrink-0 transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 z-50 min-w-[160px] bg-white rounded-lg shadow-lg border border-[#e8ecf4] py-1 max-h-72 overflow-y-auto">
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

// ─── Skeleton rows ────────────────────────────────────────────────────────────

function SkeletonRows({ count = 10 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <tr key={i}>
          {[70, 140, 80, 80, 90, 90, 90, 80, 90].map((w, j) => (
            <td key={j} className="px-4 py-3.5">
              <div className="h-4 rounded bg-[#F4F6FB] animate-pulse" style={{ width: w }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

// ─── Pagination ───────────────────────────────────────────────────────────────

interface PaginationProps {
  page: number;
  totalPages: number;
  pageSize: number;
  count: number;
  onPageChange: (p: number) => void;
  onPageSizeChange: (ps: number) => void;
}

function Pagination({
  page,
  totalPages,
  pageSize,
  count,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const from = Math.min((page - 1) * pageSize + 1, count);
  const to   = Math.min(page * pageSize, count);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-[#e8ecf4]">
      <span className="text-xs text-[#5A6070]/70 order-2 sm:order-1">
        {count > 0
          ? `Showing ${from}–${to} of ${count.toLocaleString()} commissions`
          : "No commissions found"}
      </span>

      <div className="flex items-center gap-3 order-1 sm:order-2">
        <div className="flex items-center gap-1.5">
          <label className="text-xs text-[#5A6070]/70">Rows</label>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-7 text-xs rounded-md border border-[#e8ecf4] bg-white text-[#0D1654] px-1.5 focus:outline-none focus:ring-1 focus:ring-[#0D1654]/20"
          >
            {[10, 20, 50].map((ps) => (
              <option key={ps} value={ps}>{ps}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-[#e8ecf4] bg-white text-[#5A6070] hover:bg-[#F4F6FB] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="text-xs text-[#5A6070] px-2 min-w-[70px] text-center">
            {page} / {totalPages}
          </span>
          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-[#e8ecf4] bg-white text-[#5A6070] hover:bg-[#F4F6FB] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── CommissionsTable ─────────────────────────────────────────────────────────

interface FiltersState {
  status: CommissionStatus | "all";
  type: CommissionType | "all";
  period: string;
}

export function CommissionsTable() {
  const [filters, setFilters] = useState<FiltersState>({
    status: "all",
    type:   "all",
    period: "all_time",
  });
  const [page, setPage]         = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const handleFiltersChange = useCallback((next: Partial<FiltersState>) => {
    setFilters((prev) => ({ ...prev, ...next }));
    setPage(1);
  }, []);

  const hasActiveFilters =
    filters.status !== "all" ||
    filters.type !== "all" ||
    filters.period !== "all_time";

  function clearAll() {
    setFilters({ status: "all", type: "all", period: "all_time" });
    setPage(1);
  }

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["commissions", filters, page, pageSize],
    queryFn:  () =>
      fetchCommissions({
        page,
        pageSize,
        status: filters.status,
        type:   filters.type,
        period: filters.period,
      }),
    placeholderData: (prev) => prev,
  });

  const table = useReactTable<Commission>({
    data:             data?.data ?? [],
    columns:          COLUMNS,
    getCoreRowModel:  getCoreRowModel(),
    manualPagination: true,
  });

  return (
    <div className="bg-white rounded-lg shadow-sm border border-[#e8ecf4] overflow-hidden">
      {/* Header + Filters */}
      <div className="px-4 py-3.5 border-b border-[#e8ecf4] flex flex-col sm:flex-row sm:items-center gap-3">
        <p className="text-sm font-semibold text-[#0D1654] shrink-0">Commission History</p>

        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <FilterDropdown
            value={filters.status}
            options={STATUS_OPTIONS}
            onChange={(v) => handleFiltersChange({ status: v as CommissionStatus | "all" })}
          />
          <FilterDropdown
            value={filters.type}
            options={TYPE_OPTIONS}
            onChange={(v) => handleFiltersChange({ type: v as CommissionType | "all" })}
          />
          <FilterDropdown
            value={filters.period}
            options={PERIOD_OPTIONS}
            onChange={(v) => handleFiltersChange({ period: v })}
          />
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
          {typeof data?.count === "number" && (
            <span className="text-sm text-[#5A6070]/70 hidden sm:block shrink-0 ml-1">
              {data.count.toLocaleString()} record{data.count !== 1 ? "s" : ""}
            </span>
          )}
        </div>
      </div>

      {/* Error */}
      {isError && (
        <div className="flex items-center gap-3 px-4 py-3 bg-red-50 border-b border-red-100 text-sm text-red-700">
          <span className="font-semibold">Error:</span>
          {error instanceof Error ? error.message : "Failed to load commissions"}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-[#e8ecf4] bg-[#F4F6FB]">
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-[#5A6070]/80 whitespace-nowrap select-none"
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {isLoading ? (
              <SkeletonRows count={pageSize > 10 ? 10 : pageSize} />
            ) : data?.data.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className="py-16 text-center">
                  <p className="text-sm text-[#5A6070]/70">No commissions found</p>
                  <p className="text-xs text-[#5A6070]/50 mt-1">
                    Try adjusting your filters
                  </p>
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-[#F4F6FB] last:border-0 hover:bg-[#F4F6FB]/70 transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3.5">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data && (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          pageSize={pageSize}
          count={data.count}
          onPageChange={setPage}
          onPageSizeChange={(ps) => {
            setPageSize(ps);
            setPage(1);
          }}
        />
      )}
    </div>
  );
}
