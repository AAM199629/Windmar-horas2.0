"use client";

import { useDroppable } from "@dnd-kit/core";
import { Zap, DollarSign } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import { DealCard } from "@/components/pipeline/deal-card";
import type { Deal, DealStage } from "@/types";

// ─── Stage accent colors (maps stage → top border hex) ───────────────────────
// Mirrors the StatusBadge color palette intent

const STAGE_ACCENT: Record<DealStage, string> = {
  signed:                 "#3B82F6", // blue-500
  pre_engineering:        "#6366F1", // indigo-500
  engineering_complete:   "#8B5CF6", // violet-500
  ntp_submitted:          "#F59E0B", // amber-500
  ntp_approved:           "#D97706", // amber-600
  permit_submitted:       "#F97316", // orange-500
  permit_approved:        "#84CC16", // lime-500
  installation_scheduled: "#14B8A6", // teal-500
  installed:              "#10B981", // emerald-500
  inspection_passed:      "#22C55E", // green-500
  pto_submitted:          "#06B6D4", // cyan-500
  pto_approved:           "#16A34A", // green-600
  cancelled:              "#EF4444", // red-500
};

// ─── Column data ──────────────────────────────────────────────────────────────

export interface PipelineColumnData {
  stage: DealStage;
  label: string;
  deals: Deal[];
  totalCount: number;
  totalKw: number;
  totalValue: number;
}

// ─── PipelineColumn ───────────────────────────────────────────────────────────

interface PipelineColumnProps {
  column: PipelineColumnData;
  isOver?: boolean;
}

export function PipelineColumn({ column }: PipelineColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: column.stage });

  const accentColor = STAGE_ACCENT[column.stage];

  return (
    <div className="flex flex-col w-72 shrink-0 h-full">
      {/* Column card container */}
      <div
        ref={setNodeRef}
        className={cn(
          "flex flex-col flex-1 rounded-xl bg-[#F4F6FB] border border-[#e8ecf4] min-h-0",
          "transition-colors duration-150",
          isOver && "bg-[#EEF2FF] border-[#0D1654]/30 ring-2 ring-[#0D1654]/10"
        )}
        style={{ borderTop: `3px solid ${accentColor}` }}
      >
        {/* ── Column header ─────────────────────────────────────────────────── */}
        <div className="px-3 py-2.5 border-b border-[#e8ecf4]/70">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            {/* Stage label */}
            <h3 className="text-xs font-bold text-[#0D1654] leading-tight truncate">
              {column.label}
            </h3>
            {/* Count badge */}
            <span
              className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold text-white shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              {column.totalCount}
            </span>
          </div>

          {/* Stats row */}
          <div className="flex items-center gap-2">
            {column.totalKw > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[10px] text-[#5A6070]">
                <Zap className="h-2.5 w-2.5 text-[#F5A623]" />
                {column.totalKw.toFixed(1)} kW
              </span>
            )}
            {column.totalValue > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[10px] text-[#5A6070]">
                <DollarSign className="h-2.5 w-2.5 text-[#22C55E]" />
                {formatCurrency(column.totalValue, { compact: true })}
              </span>
            )}
            {column.totalCount === 0 && (
              <span className="text-[10px] text-[#5A6070]/50">Empty</span>
            )}
          </div>
        </div>

        {/* ── Cards list ────────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-2 py-2 space-y-2 min-h-[120px]">
          {column.deals.length === 0 ? (
            <div
              className={cn(
                "flex items-center justify-center h-full min-h-[80px] rounded-lg border-2 border-dashed",
                isOver
                  ? "border-[#0D1654]/30 bg-[#0D1654]/5"
                  : "border-[#e8ecf4] bg-transparent"
              )}
            >
              <p className="text-[10px] text-[#5A6070]/40 text-center px-2">
                {isOver ? "Drop here" : "No deals"}
              </p>
            </div>
          ) : (
            column.deals.map((deal) => (
              <DealCard key={deal.id} deal={deal} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
