"use client";

import { useState, useCallback, useRef } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PipelineColumn, type PipelineColumnData } from "@/components/pipeline/pipeline-column";
import { DragOverlayCard } from "@/components/pipeline/deal-card";
import { PipelineFilters, type PipelineFiltersState } from "@/components/pipeline/pipeline-filters";
import type { Deal, DealStage } from "@/types";

// ─── API types ────────────────────────────────────────────────────────────────

interface PipelineResponse {
  columns: PipelineColumnData[];
  totalDeals: number;
}

// ─── Fetch ────────────────────────────────────────────────────────────────────

async function fetchPipeline(
  search: string,
  consultant: string
): Promise<PipelineResponse> {
  const qs = new URLSearchParams();
  if (search.trim()) qs.set("search", search.trim());
  // consultant filter maps to a text search on consultant name via the API
  // (the API currently supports consultantId, but we pass search to filter by name)
  // For now this is passed as part of the search term; a dedicated param can be added later.

  const res = await fetch(`/api/sales/pipeline?${qs.toString()}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? "Failed to fetch pipeline");
  }
  return res.json() as Promise<PipelineResponse>;
}

// ─── Move mutation ────────────────────────────────────────────────────────────

async function moveDeal(dealId: string, newStage: DealStage): Promise<void> {
  const res = await fetch("/api/sales/pipeline/move", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dealId, newStage }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? "Failed to move deal");
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function applyClientFilter(
  columns: PipelineColumnData[],
  consultant: string
): PipelineColumnData[] {
  if (!consultant.trim()) return columns;
  const term = consultant.trim().toLowerCase();
  return columns.map((col) => ({
    ...col,
    deals: col.deals.filter(
      (d) => d.consultant?.name.toLowerCase().includes(term) ?? false
    ),
    totalCount: col.deals.filter(
      (d) => d.consultant?.name.toLowerCase().includes(term) ?? false
    ).length,
  }));
}

function reorderColumns(
  columns: PipelineColumnData[],
  dealId: string,
  fromStage: DealStage,
  toStage: DealStage
): PipelineColumnData[] {
  if (fromStage === toStage) return columns;

  let movedDeal: Deal | undefined;

  const updated = columns.map((col) => {
    if (col.stage === fromStage) {
      const next = col.deals.filter((d) => {
        if (d.id === dealId) {
          movedDeal = d;
          return false;
        }
        return true;
      });
      return {
        ...col,
        deals: next,
        totalCount: next.length,
        totalKw: next.reduce((s, d) => s + (d.systemSizeKw ?? 0), 0),
        totalValue: next.reduce((s, d) => s + (d.epcValue ?? 0), 0),
      };
    }
    return col;
  });

  if (!movedDeal) return columns;

  const updatedDeal: Deal = { ...movedDeal, stage: toStage };

  return updated.map((col) => {
    if (col.stage === toStage) {
      const next = [updatedDeal, ...col.deals];
      return {
        ...col,
        deals: next,
        totalCount: next.length,
        totalKw: next.reduce((s, d) => s + (d.systemSizeKw ?? 0), 0),
        totalValue: next.reduce((s, d) => s + (d.epcValue ?? 0), 0),
      };
    }
    return col;
  });
}

// ─── Error toast ──────────────────────────────────────────────────────────────

function MoveErrorBanner({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 mb-3">
      <span>
        <span className="font-semibold">Move failed:</span> {message}. Stage reverted.
      </span>
      <button
        onClick={onDismiss}
        className="text-red-500 hover:text-red-700 font-bold text-base leading-none shrink-0"
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  );
}

// ─── PipelineBoard ────────────────────────────────────────────────────────────

export function PipelineBoard() {
  const queryClient = useQueryClient();

  // ── Filters ────────────────────────────────────────────────────────────────
  const [filters, setFilters] = useState<PipelineFiltersState>({
    search: "",
    consultant: "",
  });

  // ── Server data ────────────────────────────────────────────────────────────
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["pipeline", filters.search],
    queryFn: () => fetchPipeline(filters.search, filters.consultant),
    staleTime: 30_000,
  });

  // ── Local board state (enables optimistic updates) ─────────────────────────
  // Initialized lazily — stays null until first server fetch, then takes over
  // so optimistic updates don't get wiped by background refetches.
  const [localColumns, setLocalColumns] = useState<PipelineColumnData[] | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);

  const serverColumns = data?.columns ?? null;

  // Seed local state once on first successful fetch, then keep driving it
  // ourselves (optimistic). We don't re-sync after that to avoid wiping
  // in-flight optimistic changes. invalidateQueries after success handles refresh.
  const seededRef = useRef(false);
  if (serverColumns && !seededRef.current) {
    seededRef.current = true;
    setLocalColumns(serverColumns);
  }

  const baseColumns = localColumns ?? serverColumns;

  // ── Active drag state ──────────────────────────────────────────────────────
  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);

  // ── DnD sensors ───────────────────────────────────────────────────────────
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Snapshot ref used for optimistic-update rollback
  const rollbackRef = useRef<PipelineColumnData[] | null>(null);

  // ── Move mutation ──────────────────────────────────────────────────────────
  const mutation = useMutation({
    mutationFn: ({ dealId, newStage }: { dealId: string; newStage: DealStage }) =>
      moveDeal(dealId, newStage),
    onError: (err) => {
      // Revert optimistic update using the saved snapshot
      if (rollbackRef.current) {
        setLocalColumns(rollbackRef.current);
        rollbackRef.current = null;
      }
      setMoveError(err instanceof Error ? err.message : "Unknown error");
    },
    onSuccess: () => {
      rollbackRef.current = null;
      // Invalidate in background — but don't reset local state (it's already correct)
      void queryClient.invalidateQueries({ queryKey: ["pipeline"] });
    },
  });

  // ── Drag handlers ──────────────────────────────────────────────────────────
  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const dealId = String(event.active.id);
      const found = baseColumns?.flatMap((c) => c.deals).find((d) => d.id === dealId) ?? null;
      setActiveDeal(found);
    },
    [baseColumns]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveDeal(null);

      const { active, over } = event;
      if (!over || !baseColumns) return;

      const dealId = String(active.id);
      const toStage = String(over.id) as DealStage;

      // Find current stage of the card
      const fromColumn = baseColumns.find((c) => c.deals.some((d) => d.id === dealId));
      if (!fromColumn || fromColumn.stage === toStage) return;

      const fromStage = fromColumn.stage;

      // Save snapshot for potential rollback
      rollbackRef.current = baseColumns;

      // Optimistic update
      setLocalColumns((cols) =>
        reorderColumns(cols ?? baseColumns, dealId, fromStage, toStage)
      );

      // Fire the mutation
      mutation.mutate({ dealId, newStage: toStage });
    },
    [baseColumns, mutation]
  );

  // ── Derived display columns (apply client-side consultant filter) ───────────
  const displayColumns = baseColumns
    ? applyClientFilter(baseColumns, filters.consultant)
    : null;

  const totalDeals = displayColumns?.reduce((s, c) => s + c.totalCount, 0) ?? 0;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col min-h-0 flex-1">
      {/* Filters */}
      <div className="px-1 pb-3">
        <PipelineFilters
          value={filters}
          onChange={setFilters}
          totalDeals={totalDeals}
        />
      </div>

      {/* Error banner */}
      {moveError && (
        <MoveErrorBanner message={moveError} onDismiss={() => setMoveError(null)} />
      )}

      {/* Loading skeleton */}
      {isLoading && !displayColumns && (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="w-72 shrink-0 h-48 rounded-xl bg-[#F4F6FB] border border-[#e8ecf4] animate-pulse"
            />
          ))}
        </div>
      )}

      {/* Error state */}
      {isError && (
        <div className="flex items-center gap-3 px-4 py-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-700">
          <span className="font-semibold">Error:</span>
          {error instanceof Error ? error.message : "Failed to load pipeline"}
        </div>
      )}

      {/* Kanban board */}
      {displayColumns && (
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-3 overflow-x-auto pb-4 flex-1 min-h-0 items-start">
            {displayColumns.map((column) => (
              <PipelineColumn key={column.stage} column={column} />
            ))}
          </div>

          <DragOverlay dropAnimation={null}>
            {activeDeal ? <DragOverlayCard deal={activeDeal} /> : null}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  );
}
