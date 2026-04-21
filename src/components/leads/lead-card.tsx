"use client";

import { CalendarDays, MapPin, Phone } from "lucide-react";
import { cn, formatDate, getInitials } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import type { Lead } from "@/types";

// ─── Props ────────────────────────────────────────────────────────────────────

interface LeadCardProps {
  lead: Lead;
  className?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function LeadCard({ lead, className }: LeadCardProps) {
  const consultantName = lead.consultant?.name ?? null;
  const initials       = consultantName ? getInitials(consultantName) : null;
  const avatarUrl      = lead.consultant?.avatarUrl ?? null;

  return (
    <div
      className={cn(
        "bg-white rounded-lg shadow-sm border border-[#e8ecf4] p-4",
        "hover:shadow-md transition-shadow duration-150",
        className
      )}
    >
      {/* ── Top row: deal code + status ───────────────────────────────────── */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="font-mono text-xs font-semibold text-[#E88B0C] tracking-wide">
          {lead.dealCode}
        </span>
        <StatusBadge status={lead.status} size="sm" />
      </div>

      {/* ── Customer name ─────────────────────────────────────────────────── */}
      <p className="text-sm font-bold text-[#0D1654] leading-snug mb-1 truncate">
        {lead.customerName}
      </p>

      {/* ── Address ───────────────────────────────────────────────────────── */}
      <div className="flex items-start gap-1.5 mb-1">
        <MapPin className="h-3.5 w-3.5 text-[#5A6070]/50 mt-0.5 shrink-0" />
        <div className="min-w-0">
          <p className="text-xs text-[#5A6070] truncate">{lead.address}</p>
          {lead.municipio && (
            <p className="text-[10px] text-[#5A6070]/60">{lead.municipio}</p>
          )}
        </div>
      </div>

      {/* ── Phone ─────────────────────────────────────────────────────────── */}
      {lead.phone && (
        <div className="flex items-center gap-1.5 mb-1">
          <Phone className="h-3.5 w-3.5 text-[#5A6070]/50 shrink-0" />
          <p className="text-xs text-[#5A6070]">{lead.phone}</p>
        </div>
      )}

      {/* ── Appointment date ──────────────────────────────────────────────── */}
      {lead.appointmentDate && (
        <div className="flex items-center gap-1.5 mb-3">
          <CalendarDays className="h-3.5 w-3.5 text-[#E88B0C]/70 shrink-0" />
          <p className="text-xs text-[#E88B0C] font-medium">
            {formatDate(lead.appointmentDate)}
          </p>
        </div>
      )}

      {/* ── Bottom row: source + consultant ───────────────────────────────── */}
      <div
        className={cn(
          "flex items-center justify-between gap-2",
          (lead.appointmentDate || lead.phone) ? "mt-3 pt-3 border-t border-[#e8ecf4]" : "mt-3"
        )}
      >
        {/* Source badge */}
        {lead.source ? (
          <span className="inline-flex items-center rounded-full bg-[#F4F6FB] border border-[#e8ecf4] px-2 py-0.5 text-[10px] font-medium text-[#5A6070]">
            {lead.source}
          </span>
        ) : (
          <span className="text-[10px] text-[#5A6070]/30">No source</span>
        )}

        {/* Consultant avatar */}
        {consultantName && initials ? (
          <div className="flex items-center gap-1.5 shrink-0">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={consultantName}
                className="w-6 h-6 rounded-full object-cover"
              />
            ) : (
              <span className="inline-flex w-6 h-6 rounded-full bg-[#0D1654]/10 text-[#0D1654] text-[10px] font-bold items-center justify-center shrink-0">
                {initials}
              </span>
            )}
            <span className="text-[10px] text-[#5A6070] truncate max-w-[90px]">
              {consultantName}
            </span>
          </div>
        ) : (
          <span className="text-[10px] text-[#5A6070]/30">Unassigned</span>
        )}
      </div>
    </div>
  );
}
