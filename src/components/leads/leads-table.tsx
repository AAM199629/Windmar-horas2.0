"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import {
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from "lucide-react";
import { cn, formatDate, getInitials } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import type { Lead, LeadStatus, PaginatedResponse } from "@/types";

// ─── Constants ────────────────────────────────────────────────────────────────

const SORT_COLUMN_MAP: Record<string, string> = {
  customerName:    "customer_name",
  appointmentDate: "appointment_date",
  createdAt:       "created_at",
};

const ALL_STATUSES: LeadStatus[] = [
  "new",
  "appointment_set",
  "sat_down",
  "proposal",
  "sold",
  "credit_fail",
  "dq_lost",
];

const STATUS_LABELS: Record<LeadStatus, string> = {
  new:             "New",
  appointment_set: "Appt. Set",
  sat_down:        "Sat Down",
  proposal:        "Proposal",
  sold:            "Sold",
  credit_fail:     "Credit Fail",
  dq_lost:         "DQ / Lost",
};

const PERIOD_OPTIONS = [
  { value: "this_month",  label: "This Month" },
  { value: "last_month",  label: "Last Month" },
  { value: "3m",          label: "3 Months" },
  { value: "6m",          label: "6 Months" },
  { value: "ytd",         label: "YTD" },
  { value: "all_time",    label: "All Time" },
] as const;

type PeriodValue = (typeof PERIOD_OPTIONS)[number]["value"];

// ─── Filter state ─────────────────────────────────────────────────────────────

interface LeadsFiltersState {
  search: string;
  status: LeadStatus | "all";
  period: PeriodValue;
}

const DEFAULT_FILTERS: LeadsFiltersState = {
  search: "",
  status: "all",
  period: "all_time",
};

// ─── API fetch ────────────────────────────────────────────────────────────────

interface FetchLeadsParams {
  page:     number;
  pageSize: number;
  search:   string;
  status:   string;
  period:   string;
  sort:     string;
  order:    "asc" | "desc";
}

async function fetchLeads(params: FetchLeadsParams): Promise<PaginatedResponse<Lead>> {
  const qs = new URLSearchParams({
    page:     String(params.page),
    pageSize: String(params.pageSize),
    sort:     params.sort,
    order:    params.order,
    period:   params.period,
  });
  if (params.search.trim())                     qs.set("search", params.search.trim());
  if (params.status && params.status !== "all") qs.set("status", params.status);

  const res = await fetch(`/api/leads?${qs.toString()}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? "Failed to fetch leads");
  }
  return res.json() as Promise<PaginatedResponse<Lead>>;
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

function Avatar({ name, avatarUrl }: { name: string; avatarUrl?: string | null }) {
  return avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={avatarUrl} alt={name} className="w-6 h-6 rounded-full object-cover shrink-0" />
  ) : (
    <span className="inline-flex w-6 h-6 rounded-full bg-[#0D1654]/10 text-[#0D1654] text-[10px] font-bold items-center justify-center shrink-0">
      {getInitials(name)}
    </span>
  );
}

// ─── Column definitions ───────────────────────────────────────────────────────

const COLUMNS: ColumnDef<Lead>[] = [
  {
    id:            "dealCode",
    accessorKey:   "dealCode",
    header:        "Deal #",
    enableSorting: false,
    cell:          ({ row }) => (
      <span className="font-mono text-xs font-semibold text-[#E88B0C] tracking-wide">
        {row.original.dealCode}
      </span>
    ),
  },
  {
    id:            "customerName",
    accessorKey:   "customerName",
    header:        "Customer",
    enableSorting: true,
    cell:          ({ row }) => (
      <p className="text-sm font-semibold text-[#0D1654] truncate max-w-[160px]">
        {row.original.customerName}
      </p>
    ),
  },
  {
    id:            "address",
    accessorKey:   "address",
    header:        "Address / Municipio",
    enableSorting: false,
    cell:          ({ row }) => (
      <div className="min-w-0">
        <p className="text-xs text-[#5A6070] truncate max-w-[180px]">{row.original.address}</p>
        {row.original.municipio && (
          <p className="text-[10px] font-medium text-[#5A6070]/70 truncate">{row.original.municipio}</p>
        )}
      </div>
    ),
  },
  {
    id:            "status",
    accessorKey:   "status",
    header:        "Status",
    enableSorting: false,
    cell:          ({ row }) => <StatusBadge status={row.original.status} size="sm" />,
  },
  {
    id:            "source",
    accessorKey:   "source",
    header:        "Source",
    enableSorting: false,
    cell:          ({ row }) =>
      row.original.source ? (
        <span className="text-xs text-[#5A6070]">{row.original.source}</span>
      ) : (
        <span className="text-xs text-[#5A6070]/40">—</span>
      ),
  },
  {
    id:            "consultant",
    accessorKey:   "consultant",
    header:        "Consultant",
    enableSorting: false,
    cell:          ({ row }) => {
      const c = row.original.consultant;
      if (!c) return <span className="text-xs text-[#5A6070]/40">—</span>;
      return (
        <div className="flex items-center gap-1.5">
          <Avatar name={c.name} avatarUrl={c.avatarUrl} />
          <span className="text-xs text-[#0D1654] truncate max-w-[100px]">{c.name}</span>
        </div>
      );
    },
  },
  {
    id:            "appointmentDate",
    accessorKey:   "appointmentDate",
    header:        "Appt. Date",
    enableSorting: true,
    cell:          ({ row }) => (
      <span className="text-xs text-[#5A6070]">
        {row.original.appointmentDate ? formatDate(row.original.appointmentDate) : "—"}
      </span>
    ),
  },
  {
    id:            "createdAt",
    accessorKey:   "createdAt",
    header:        "Created",
    enableSorting: true,
    cell:          ({ row }) => (
      <span className="text-xs text-[#5A6070]">{formatDate(row.original.createdAt)}</span>
    ),
  },
];

// ─── Sort icon ────────────────────────────────────────────────────────────────

function SortIcon({ direction }: { direction: "asc" | "desc" | false }) {
  if (direction === "asc")  return <ChevronUp   className="h-3.5 w-3.5 ml-1 shrink-0" />;
  if (direction === "desc") return <ChevronDown  className="h-3.5 w-3.5 ml-1 shrink-0" />;
  return <ChevronsUpDown className="h-3.5 w-3.5 ml-1 shrink-0 opacity-40" />;
}

// ─── Skeleton rows ────────────────────────────────────────────────────────────

function SkeletonRows({ count = 10 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <tr key={i}>
          {[80, 140, 180, 90, 80, 120, 80, 80].map((w, j) => (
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
  page:              number;
  totalPages:        number;
  pageSize:          number;
  count:             number;
  onPageChange:      (p: number) => void;
  onPageSizeChange:  (ps: number) => void;
}

function Pagination({
  page, totalPages, pageSize, count, onPageChange, onPageSizeChange,
}: PaginationProps) {
  const from = Math.min((page - 1) * pageSize + 1, count);
  const to   = Math.min(page * pageSize, count);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-[#e8ecf4]">
      <span className="text-xs text-[#5A6070]/70 order-2 sm:order-1">
        {count > 0 ? `Showing ${from}–${to} of ${count.toLocaleString()} leads` : "No leads found"}
      </span>
      <div className="flex items-center gap-3 order-1 sm:order-2">
        <div className="flex items-center gap-1.5">
          <label className="text-xs text-[#5A6070]/70">Rows</label>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-7 text-xs rounded-md border border-[#e8ecf4] bg-white text-[#0D1654] px-1.5 focus:outline-none focus:ring-1 focus:ring-[#0D1654]/20"
          >
            {[10, 20, 50, 100].map((ps) => (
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

// ─── Filters bar ─────────────────────────────────────────────────────────────

interface FiltersBarProps {
  filters:   LeadsFiltersState;
  onChange:  (next: LeadsFiltersState) => void;
  totalCount?: number;
}

function FiltersBar({ filters, onChange, totalCount }: FiltersBarProps) {
  // Debounced search
  const [localSearch, setLocalSearch] = useState(filters.search);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLocalSearch(filters.search);
  }, [filters.search]);

  function handleSearchChange(value: string) {
    setLocalSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onChange({ ...filters, search: value });
    }, 300);
  }

  const isDirty =
    filters.search !== DEFAULT_FILTERS.search ||
    filters.status !== DEFAULT_FILTERS.status ||
    filters.period !== DEFAULT_FILTERS.period;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5A6070]/50 pointer-events-none" />
        <input
          type="text"
          value={localSearch}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search leads…"
          className="h-8 pl-8 pr-3 text-sm rounded-md border border-[#e8ecf4] bg-white text-[#0D1654] placeholder:text-[#5A6070]/40 focus:outline-none focus:ring-1 focus:ring-[#0D1654]/20 w-48"
        />
      </div>

      {/* Status filter */}
      <select
        value={filters.status}
        onChange={(e) =>
          onChange({ ...filters, status: e.target.value as LeadStatus | "all" })
        }
        className="h-8 text-sm rounded-md border border-[#e8ecf4] bg-white text-[#0D1654] px-2.5 focus:outline-none focus:ring-1 focus:ring-[#0D1654]/20"
      >
        <option value="all">All Statuses</option>
        {ALL_STATUSES.map((s) => (
          <option key={s} value={s}>{STATUS_LABELS[s]}</option>
        ))}
      </select>

      {/* Period filter */}
      <select
        value={filters.period}
        onChange={(e) =>
          onChange({ ...filters, period: e.target.value as PeriodValue })
        }
        className="h-8 text-sm rounded-md border border-[#e8ecf4] bg-white text-[#0D1654] px-2.5 focus:outline-none focus:ring-1 focus:ring-[#0D1654]/20"
      >
        {PERIOD_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>

      {/* Clear filters */}
      {isDirty && (
        <button
          onClick={() => {
            setLocalSearch("");
            onChange(DEFAULT_FILTERS);
          }}
          className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium rounded-md border border-[#e8ecf4] text-[#5A6070] hover:bg-[#F4F6FB] hover:text-[#0D1654] transition-colors"
        >
          <X className="h-3 w-3" />
          Clear
        </button>
      )}

      {/* Total count */}
      {totalCount !== undefined && (
        <span className="ml-auto text-xs text-[#5A6070]/60">
          {totalCount.toLocaleString()} total
        </span>
      )}
    </div>
  );
}

// ─── LeadsTable ───────────────────────────────────────────────────────────────

export function LeadsTable() {
  const [filters, setFilters] = useState<LeadsFiltersState>(DEFAULT_FILTERS);
  const [page, setPage]         = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sorting, setSorting]   = useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);

  const handleFiltersChange = useCallback((next: LeadsFiltersState) => {
    setFilters(next);
    setPage(1);
  }, []);

  const activeSortId  = sorting[0]?.id ?? "createdAt";
  const activeSortKey = SORT_COLUMN_MAP[activeSortId] ?? "created_at";
  const sortOrder     = sorting[0]?.desc === false ? "asc" : "desc";

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["leads", filters, page, pageSize, activeSortKey, sortOrder],
    queryFn:  () =>
      fetchLeads({
        page,
        pageSize,
        search: filters.search,
        status: filters.status,
        period: filters.period,
        sort:   activeSortKey,
        order:  sortOrder,
      }),
    placeholderData: (prev) => prev,
  });

  const table = useReactTable<Lead>({
    data:             data?.data ?? [],
    columns:          COLUMNS,
    getCoreRowModel:  getCoreRowModel(),
    manualSorting:    true,
    manualPagination: true,
    state:            { sorting },
    onSortingChange: (updater) => {
      setSorting(updater);
      setPage(1);
    },
  });

  return (
    <div className="bg-white rounded-lg shadow-sm border border-[#e8ecf4] overflow-hidden">
      {/* Filters bar */}
      <div className="px-4 py-3.5 border-b border-[#e8ecf4]">
        <FiltersBar
          filters={filters}
          onChange={handleFiltersChange}
          totalCount={data?.count}
        />
      </div>

      {/* Error state */}
      {isError && (
        <div className="flex items-center gap-3 px-4 py-3 bg-red-50 border-b border-red-100 text-sm text-red-700">
          <span className="font-semibold">Error:</span>
          {error instanceof Error ? error.message : "Failed to load leads"}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-[#e8ecf4] bg-[#F4F6FB]">
                {hg.headers.map((header) => {
                  const isSortable = header.column.getCanSort();
                  const sortDir    = header.column.getIsSorted();

                  return (
                    <th
                      key={header.id}
                      onClick={isSortable ? header.column.getToggleSortingHandler() : undefined}
                      className={cn(
                        "px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-[#5A6070]/80 whitespace-nowrap select-none",
                        isSortable && "cursor-pointer hover:text-[#0D1654]",
                        sortDir && "text-[#0D1654]"
                      )}
                    >
                      <span className="inline-flex items-center">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {isSortable && <SortIcon direction={sortDir} />}
                      </span>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {isLoading ? (
              <SkeletonRows count={pageSize > 10 ? 10 : pageSize} />
            ) : data?.data.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className="py-16 text-center">
                  <p className="text-sm text-[#5A6070]/70">No leads found</p>
                  <p className="text-xs text-[#5A6070]/50 mt-1">
                    Try adjusting your filters or search term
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
