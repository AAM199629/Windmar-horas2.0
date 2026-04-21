"use client";

import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ChevronUp, ChevronDown, ChevronsUpDown, ChevronLeft, ChevronRight, Zap } from "lucide-react";
import Link from "next/link";
import { cn, formatCurrency, formatDate, formatKw, getInitials } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import { DealsFilters, type DealsFilters as FiltersState } from "@/components/deals/deals-filters";
import type { Deal, PaginatedResponse } from "@/types";

// ─── API sort column mapping ──────────────────────────────────────────────────

const SORT_COLUMN_MAP: Record<string, string> = {
  dealCode:    "deal_code",
  customerName:"customer_name",
  address:     "customer_name", // no address sort in API, fall back
  stage:       "stage",
  systemSizeKw:"system_size_kw",
  epcValue:    "epc_value",
  createdAt:   "created_at",
};

// ─── Fetch function ───────────────────────────────────────────────────────────

interface FetchDealsParams {
  page: number;
  pageSize: number;
  search: string;
  stage: string;
  period: string;
  sort: string;
  order: "asc" | "desc";
}

async function fetchDeals(params: FetchDealsParams): Promise<PaginatedResponse<Deal>> {
  const qs = new URLSearchParams({
    page:     String(params.page),
    pageSize: String(params.pageSize),
    sort:     params.sort,
    order:    params.order,
    period:   params.period,
  });
  if (params.search.trim())          qs.set("search", params.search.trim());
  if (params.stage && params.stage !== "all") qs.set("stage", params.stage);

  const res = await fetch(`/api/sales/deals?${qs.toString()}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? "Failed to fetch deals");
  }
  return res.json() as Promise<PaginatedResponse<Deal>>;
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

function Avatar({ name, avatarUrl }: { name: string; avatarUrl?: string | null }) {
  return avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={avatarUrl}
      alt={name}
      className="w-6 h-6 rounded-full object-cover shrink-0"
    />
  ) : (
    <span className="inline-flex w-6 h-6 rounded-full bg-[#0D1654]/10 text-[#0D1654] text-[10px] font-bold items-center justify-center shrink-0 shrink-0">
      {getInitials(name)}
    </span>
  );
}

// ─── Column definitions ───────────────────────────────────────────────────────

const COLUMNS: ColumnDef<Deal>[] = [
  {
    id:           "dealCode",
    accessorKey:  "dealCode",
    header:       "Deal #",
    enableSorting: true,
    cell:          ({ row }) => (
      <span className="font-mono text-xs font-semibold text-[#E88B0C] tracking-wide">
        {row.original.dealCode}
      </span>
    ),
  },
  {
    id:           "customerName",
    accessorKey:  "customerName",
    header:       "Customer",
    enableSorting: true,
    cell:          ({ row }) => (
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#0D1654] truncate">{row.original.customerName}</p>
      </div>
    ),
  },
  {
    id:           "address",
    accessorKey:  "address",
    header:       "Location",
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
    id:           "stage",
    accessorKey:  "stage",
    header:       "Stage",
    enableSorting: true,
    cell:          ({ row }) => (
      <StatusBadge status={row.original.stage} size="sm" />
    ),
  },
  {
    id:           "systemSizeKw",
    accessorKey:  "systemSizeKw",
    header:       "System",
    enableSorting: true,
    cell:          ({ row }) => (
      <div className="text-right">
        {row.original.systemSizeKw != null ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0D1654]">
            <Zap className="h-3 w-3 text-[#F5A623]" />
            {formatKw(row.original.systemSizeKw)}
          </span>
        ) : (
          <span className="text-xs text-[#5A6070]/50">—</span>
        )}
        {row.original.batteryCount != null && row.original.batteryCount > 0 && (
          <p className="text-[10px] text-[#5A6070]/70">+{row.original.batteryCount} bat.</p>
        )}
      </div>
    ),
  },
  {
    id:           "epcValue",
    accessorKey:  "epcValue",
    header:       "EPC Value",
    enableSorting: true,
    cell:          ({ row }) =>
      row.original.epcValue != null ? (
        <span className="text-sm font-semibold text-[#0D1654]">
          {formatCurrency(row.original.epcValue)}
        </span>
      ) : (
        <span className="text-xs text-[#5A6070]/50">—</span>
      ),
  },
  {
    id:           "consultant",
    accessorKey:  "consultant",
    header:       "Consultant",
    enableSorting: false,
    cell:          ({ row }) => {
      const c = row.original.consultant;
      if (!c) return <span className="text-xs text-[#5A6070]/50">—</span>;
      return (
        <div className="flex items-center gap-1.5">
          <Avatar name={c.name} avatarUrl={c.avatarUrl} />
          <span className="text-xs text-[#0D1654] truncate max-w-[100px]">{c.name}</span>
        </div>
      );
    },
  },
  {
    id:           "createdAt",
    accessorKey:  "createdAt",
    header:       "Created",
    enableSorting: true,
    cell:          ({ row }) => (
      <span className="text-xs text-[#5A6070]">{formatDate(row.original.createdAt)}</span>
    ),
  },
];

// ─── Sort icon helper ─────────────────────────────────────────────────────────

function SortIcon({ direction }: { direction: "asc" | "desc" | false }) {
  if (direction === "asc")  return <ChevronUp className="h-3.5 w-3.5 ml-1 shrink-0" />;
  if (direction === "desc") return <ChevronDown className="h-3.5 w-3.5 ml-1 shrink-0" />;
  return <ChevronsUpDown className="h-3.5 w-3.5 ml-1 shrink-0 opacity-40" />;
}

// ─── Skeleton rows ────────────────────────────────────────────────────────────

function SkeletonRows({ count = 10 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <tr key={i}>
          {[80, 140, 160, 90, 80, 90, 120, 80].map((w, j) => (
            <td key={j} className="px-4 py-3.5">
              <div className="h-4 rounded bg-[#F4F6FB] animate-pulse" style={{ width: w }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

// ─── Pagination controls ──────────────────────────────────────────────────────

interface PaginationProps {
  page: number;
  totalPages: number;
  pageSize: number;
  count: number;
  onPageChange: (p: number) => void;
  onPageSizeChange: (ps: number) => void;
}

function Pagination({ page, totalPages, pageSize, count, onPageChange, onPageSizeChange }: PaginationProps) {
  const from = Math.min((page - 1) * pageSize + 1, count);
  const to   = Math.min(page * pageSize, count);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-[#e8ecf4]">
      {/* Count info */}
      <span className="text-xs text-[#5A6070]/70 order-2 sm:order-1">
        {count > 0 ? `Showing ${from}–${to} of ${count.toLocaleString()} deals` : "No deals found"}
      </span>

      {/* Controls */}
      <div className="flex items-center gap-3 order-1 sm:order-2">
        {/* Page size */}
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

        {/* Prev / Next */}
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

// ─── DealsTable ───────────────────────────────────────────────────────────────

export function DealsTable() {
  // ── Filter + pagination state ──────────────────────────────────────────────
  const [filters, setFilters] = useState<FiltersState>({
    search: "",
    stage:  "all",
    period: "all_time",
  });
  const [page, setPage]         = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sorting, setSorting]   = useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);

  // Reset page when filters change
  const handleFiltersChange = useCallback((next: FiltersState) => {
    setFilters(next);
    setPage(1);
  }, []);

  // Derive API sort params
  const activeSortId  = sorting[0]?.id ?? "createdAt";
  const activeSortKey = SORT_COLUMN_MAP[activeSortId] ?? "created_at";
  const sortOrder     = sorting[0]?.desc === false ? "asc" : "desc";

  // ── Data fetching ──────────────────────────────────────────────────────────
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["deals", filters, page, pageSize, activeSortKey, sortOrder],
    queryFn:  () =>
      fetchDeals({
        page,
        pageSize,
        search: filters.search,
        stage:  filters.stage,
        period: filters.period,
        sort:   activeSortKey,
        order:  sortOrder,
      }),
    placeholderData: (prev) => prev, // keep previous data while refetching
  });

  // ── TanStack Table ─────────────────────────────────────────────────────────
  const table = useReactTable<Deal>({
    data:            data?.data ?? [],
    columns:         COLUMNS,
    getCoreRowModel: getCoreRowModel(),
    manualSorting:   true,
    manualPagination: true,
    state:           { sorting },
    onSortingChange: (updater) => {
      setSorting(updater);
      setPage(1);
    },
  });

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="bg-white rounded-lg shadow-sm border border-[#e8ecf4] overflow-hidden">
      {/* Filters bar */}
      <div className="px-4 py-3.5 border-b border-[#e8ecf4]">
        <DealsFilters
          value={filters}
          onChange={handleFiltersChange}
          totalCount={data?.count}
        />
      </div>

      {/* Error state */}
      {isError && (
        <div className="flex items-center gap-3 px-4 py-3 bg-red-50 border-b border-red-100 text-sm text-red-700">
          <span className="font-semibold">Error:</span>
          {error instanceof Error ? error.message : "Failed to load deals"}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px] border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-[#e8ecf4] bg-[#F4F6FB]">
                {hg.headers.map((header) => {
                  const isSortable = header.column.getCanSort();
                  const sortDir    = header.column.getIsSorted(); // "asc" | "desc" | false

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
                  <p className="text-sm text-[#5A6070]/70">No deals found</p>
                  <p className="text-xs text-[#5A6070]/50 mt-1">
                    Try adjusting your filters or search term
                  </p>
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-[#F4F6FB] last:border-0 hover:bg-[#F4F6FB]/70 transition-colors group"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3.5">
                      {/* Wrap customer name cell with a link; other cells rendered normally */}
                      {cell.column.id === "customerName" ? (
                        <Link
                          href={`/sales/deals/${row.original.id}`}
                          className="block group-hover:text-[#E88B0C] transition-colors"
                          prefetch={false}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </Link>
                      ) : (
                        flexRender(cell.column.columnDef.cell, cell.getContext())
                      )}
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
