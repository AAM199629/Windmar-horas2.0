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
  Search,
  X,
  Info,
} from "lucide-react";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import type { PaginatedResponse } from "@/types";

// ─── Local type ───────────────────────────────────────────────────────────────

interface RoofingClaim {
  id: string;
  dealId: string;
  customerName: string;
  address: string;
  claimNumber: string | null;
  status: "pending" | "in_progress" | "approved" | "denied";
  insuranceCompany: string | null;
  claimAmount: number | null;
  approvedAmount: number | null;
  submittedAt: string | null;
  createdAt: string;
}

// ─── Status badge ─────────────────────────────────────────────────────────────

const CLAIM_STATUS_STYLES: Record<RoofingClaim["status"], string> = {
  pending:     "bg-[#5A6070]/10 text-[#5A6070]",
  in_progress: "bg-[#E88B0C]/10 text-[#E88B0C]",
  approved:    "bg-[#22C55E]/10 text-[#22C55E]",
  denied:      "bg-[#EF4444]/10 text-[#EF4444]",
};

const CLAIM_STATUS_LABELS: Record<RoofingClaim["status"], string> = {
  pending:     "Pending",
  in_progress: "In Progress",
  approved:    "Approved",
  denied:      "Denied",
};

function ClaimStatusBadge({ status }: { status: RoofingClaim["status"] }) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap",
        CLAIM_STATUS_STYLES[status]
      )}
    >
      {CLAIM_STATUS_LABELS[status]}
    </span>
  );
}

// ─── Filter state ─────────────────────────────────────────────────────────────

type ClaimStatus = RoofingClaim["status"] | "all";

interface ClaimsFiltersState {
  search: string;
  status: ClaimStatus;
}

const DEFAULT_FILTERS: ClaimsFiltersState = {
  search: "",
  status: "all",
};

// ─── API fetch ────────────────────────────────────────────────────────────────

interface FetchClaimsParams {
  page:     number;
  pageSize: number;
  search:   string;
  status:   string;
}

async function fetchClaims(
  params: FetchClaimsParams
): Promise<PaginatedResponse<RoofingClaim>> {
  const qs = new URLSearchParams({
    page:     String(params.page),
    pageSize: String(params.pageSize),
  });
  if (params.search.trim())                     qs.set("search", params.search.trim());
  if (params.status && params.status !== "all") qs.set("status", params.status);

  const res = await fetch(`/api/roofing/claims?${qs.toString()}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? "Failed to fetch claims");
  }
  return res.json() as Promise<PaginatedResponse<RoofingClaim>>;
}

// ─── Column definitions ───────────────────────────────────────────────────────

const COLUMNS: ColumnDef<RoofingClaim>[] = [
  {
    id:          "customerName",
    accessorKey: "customerName",
    header:      "Customer Name",
    cell:        ({ row }) => (
      <p className="text-sm font-semibold text-[#0D1654] truncate max-w-[160px]">
        {row.original.customerName}
      </p>
    ),
  },
  {
    id:          "address",
    accessorKey: "address",
    header:      "Address",
    cell:        ({ row }) => (
      <p className="text-xs text-[#5A6070] truncate max-w-[180px]">
        {row.original.address}
      </p>
    ),
  },
  {
    id:          "claimNumber",
    accessorKey: "claimNumber",
    header:      "Claim #",
    cell:        ({ row }) =>
      row.original.claimNumber ? (
        <span className="font-mono text-xs font-semibold text-[#0D1654] tracking-wide">
          {row.original.claimNumber}
        </span>
      ) : (
        <span className="text-xs text-[#5A6070]/40">—</span>
      ),
  },
  {
    id:          "status",
    accessorKey: "status",
    header:      "Status",
    cell:        ({ row }) => <ClaimStatusBadge status={row.original.status} />,
  },
  {
    id:          "insuranceCompany",
    accessorKey: "insuranceCompany",
    header:      "Insurance Company",
    cell:        ({ row }) =>
      row.original.insuranceCompany ? (
        <span className="text-sm text-[#5A6070]">{row.original.insuranceCompany}</span>
      ) : (
        <span className="text-xs text-[#5A6070]/40">—</span>
      ),
  },
  {
    id:          "claimAmount",
    accessorKey: "claimAmount",
    header:      "Claim Amount",
    cell:        ({ row }) =>
      row.original.claimAmount != null ? (
        <span className="text-sm text-[#0D1654]">{formatCurrency(row.original.claimAmount)}</span>
      ) : (
        <span className="text-xs text-[#5A6070]/40">—</span>
      ),
  },
  {
    id:          "approvedAmount",
    accessorKey: "approvedAmount",
    header:      "Approved Amount",
    cell:        ({ row }) =>
      row.original.approvedAmount != null ? (
        <span className="text-sm font-semibold text-[#22C55E]">
          {formatCurrency(row.original.approvedAmount)}
        </span>
      ) : (
        <span className="text-xs text-[#5A6070]/40">—</span>
      ),
  },
  {
    id:          "submittedAt",
    accessorKey: "submittedAt",
    header:      "Submitted Date",
    cell:        ({ row }) => (
      <span className="text-xs text-[#5A6070]">
        {row.original.submittedAt ? formatDate(row.original.submittedAt) : "—"}
      </span>
    ),
  },
];

// ─── Skeleton rows ────────────────────────────────────────────────────────────

function SkeletonRows({ count = 10 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <tr key={i}>
          {[140, 180, 90, 80, 130, 90, 90, 80].map((w, j) => (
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
  page:             number;
  totalPages:       number;
  pageSize:         number;
  count:            number;
  onPageChange:     (p: number) => void;
  onPageSizeChange: (ps: number) => void;
}

function Pagination({
  page, totalPages, pageSize, count, onPageChange, onPageSizeChange,
}: PaginationProps) {
  const from = Math.min((page - 1) * pageSize + 1, count);
  const to   = Math.min(page * pageSize, count);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-[#e8ecf4]">
      <span className="text-xs text-[#5A6070]/70 order-2 sm:order-1">
        {count > 0
          ? `Showing ${from}–${to} of ${count.toLocaleString()} claims`
          : "No claims found"}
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

// ─── Filters bar ─────────────────────────────────────────────────────────────

interface FiltersBarProps {
  filters:    ClaimsFiltersState;
  onChange:   (next: ClaimsFiltersState) => void;
  totalCount?: number;
}

const ALL_CLAIM_STATUSES: RoofingClaim["status"][] = [
  "pending",
  "in_progress",
  "approved",
  "denied",
];

function FiltersBar({ filters, onChange, totalCount }: FiltersBarProps) {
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
    filters.status !== DEFAULT_FILTERS.status;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5A6070]/50 pointer-events-none" />
        <input
          type="text"
          value={localSearch}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search claims…"
          className="h-8 pl-8 pr-3 text-sm rounded-md border border-[#e8ecf4] bg-white text-[#0D1654] placeholder:text-[#5A6070]/40 focus:outline-none focus:ring-1 focus:ring-[#0D1654]/20 w-48"
        />
      </div>

      <select
        value={filters.status}
        onChange={(e) => onChange({ ...filters, status: e.target.value as ClaimStatus })}
        className="h-8 text-sm rounded-md border border-[#e8ecf4] bg-white text-[#0D1654] px-2.5 focus:outline-none focus:ring-1 focus:ring-[#0D1654]/20"
      >
        <option value="all">All Statuses</option>
        {ALL_CLAIM_STATUSES.map((s) => (
          <option key={s} value={s}>{CLAIM_STATUS_LABELS[s]}</option>
        ))}
      </select>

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

      {totalCount !== undefined && (
        <span className="ml-auto text-xs text-[#5A6070]/60">
          {totalCount.toLocaleString()} total
        </span>
      )}
    </div>
  );
}

// ─── ClaimsTable ──────────────────────────────────────────────────────────────

export function ClaimsTable() {
  const [filters, setFilters] = useState<ClaimsFiltersState>(DEFAULT_FILTERS);
  const [page, setPage]         = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const handleFiltersChange = useCallback((next: ClaimsFiltersState) => {
    setFilters(next);
    setPage(1);
  }, []);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["roofing-claims", filters, page, pageSize],
    queryFn:  () =>
      fetchClaims({
        page,
        pageSize,
        search: filters.search,
        status: filters.status,
      }),
    placeholderData: (prev) => prev,
  });

  const isEmpty = !isLoading && data?.count === 0;

  const table = useReactTable<RoofingClaim>({
    data:             data?.data ?? [],
    columns:          COLUMNS,
    getCoreRowModel:  getCoreRowModel(),
    manualPagination: true,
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
          {error instanceof Error ? error.message : "Failed to load claims"}
        </div>
      )}

      {/* Info banner — shown when table is empty (not provisioned yet) */}
      {isEmpty && (
        <div className="flex items-start gap-3 mx-4 my-4 p-4 bg-[#E88B0C]/10 border border-[#E88B0C]/20 rounded-xl">
          <Info className="h-5 w-5 text-[#E88B0C] shrink-0 mt-0.5" />
          <p className="text-sm text-[#0D1654]">
            Roofing claims will appear here once the{" "}
            <code className="font-mono text-xs bg-[#E88B0C]/10 px-1 py-0.5 rounded">
              roofing_claims
            </code>{" "}
            table is set up in Supabase.
          </p>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse">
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
            ) : isEmpty ? (
              <tr>
                <td colSpan={COLUMNS.length} className="py-8" />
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
          totalPages={Math.max(data.totalPages, 1)}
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
