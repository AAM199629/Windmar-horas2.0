"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Zap, DollarSign } from "lucide-react";
import { cn, formatCurrency, formatKw, getInitials } from "@/lib/utils";
import type { Deal } from "@/types";

// ─── Avatar ───────────────────────────────────────────────────────────────────

function Avatar({ name, avatarUrl }: { name: string; avatarUrl?: string | null }) {
  return avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={avatarUrl}
      alt={name}
      className="w-5 h-5 rounded-full object-cover shrink-0"
    />
  ) : (
    <span className="inline-flex w-5 h-5 rounded-full bg-[#0D1654]/10 text-[#0D1654] text-[9px] font-bold items-center justify-center shrink-0">
      {getInitials(name)}
    </span>
  );
}

// ─── DealCard ─────────────────────────────────────────────────────────────────

interface DealCardProps {
  deal: Deal;
  isDragging?: boolean;
}

export function DealCard({ deal, isDragging = false }: DealCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging: isCurrentlyDragging } =
    useDraggable({ id: deal.id });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        "bg-white rounded-lg border border-[#e8ecf4] shadow-sm px-3 py-2.5 cursor-grab select-none",
        "hover:shadow-md hover:border-[#0D1654]/20 transition-all duration-150",
        (isCurrentlyDragging || isDragging) && "opacity-50 scale-[0.98] shadow-lg ring-2 ring-[#E88B0C]/30"
      )}
    >
      {/* Deal code + customer name */}
      <div className="flex items-start justify-between gap-1 mb-1.5">
        <span className="font-mono text-[10px] font-semibold text-[#E88B0C] tracking-wide leading-tight">
          {deal.dealCode}
        </span>
      </div>
      <p className="text-sm font-bold text-[#0D1654] leading-tight truncate mb-1">
        {deal.customerName}
      </p>

      {/* Address / Municipio */}
      {(deal.address || deal.municipio) && (
        <div className="mb-2">
          {deal.address && (
            <p className="text-[10px] text-[#5A6070] truncate leading-tight">{deal.address}</p>
          )}
          {deal.municipio && (
            <p className="text-[10px] font-medium text-[#5A6070]/70 truncate">{deal.municipio}</p>
          )}
        </div>
      )}

      {/* System size + EPC value */}
      <div className="flex items-center gap-2 mb-2">
        {deal.systemSizeKw != null ? (
          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#0D1654] bg-[#F4F6FB] rounded px-1.5 py-0.5">
            <Zap className="h-2.5 w-2.5 text-[#F5A623]" />
            {formatKw(deal.systemSizeKw)}
          </span>
        ) : null}
        {deal.epcValue != null ? (
          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#22C55E] bg-green-50 rounded px-1.5 py-0.5">
            <DollarSign className="h-2.5 w-2.5" />
            {formatCurrency(deal.epcValue, { compact: true })}
          </span>
        ) : null}
      </div>

      {/* Consultant */}
      {deal.consultant && (
        <div className="flex items-center gap-1.5 pt-1.5 border-t border-[#F4F6FB]">
          <Avatar name={deal.consultant.name} avatarUrl={deal.consultant.avatarUrl} />
          <span className="text-[10px] text-[#5A6070] truncate">{deal.consultant.name}</span>
        </div>
      )}
    </div>
  );
}

// ─── DragOverlayCard — elevated version shown while dragging ──────────────────

export function DragOverlayCard({ deal }: { deal: Deal }) {
  return (
    <div className="bg-white rounded-lg border border-[#0D1654]/20 shadow-2xl px-3 py-2.5 w-72 rotate-2 scale-105 opacity-95 ring-2 ring-[#E88B0C]/40 cursor-grabbing">
      <div className="mb-1.5">
        <span className="font-mono text-[10px] font-semibold text-[#E88B0C] tracking-wide">
          {deal.dealCode}
        </span>
      </div>
      <p className="text-sm font-bold text-[#0D1654] leading-tight truncate mb-1">
        {deal.customerName}
      </p>
      {deal.municipio && (
        <p className="text-[10px] font-medium text-[#5A6070]/70 truncate mb-2">{deal.municipio}</p>
      )}
      <div className="flex items-center gap-2">
        {deal.systemSizeKw != null && (
          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#0D1654] bg-[#F4F6FB] rounded px-1.5 py-0.5">
            <Zap className="h-2.5 w-2.5 text-[#F5A623]" />
            {formatKw(deal.systemSizeKw)}
          </span>
        )}
        {deal.epcValue != null && (
          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#22C55E] bg-green-50 rounded px-1.5 py-0.5">
            <DollarSign className="h-2.5 w-2.5" />
            {formatCurrency(deal.epcValue, { compact: true })}
          </span>
        )}
      </div>
    </div>
  );
}
