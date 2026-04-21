"use client";

import { useState, useMemo } from "react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { LeadCard } from "@/components/leads/lead-card";
import type { Lead } from "@/types";

// ─── Props ────────────────────────────────────────────────────────────────────

interface CalendarViewProps {
  leads: Lead[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Strips time from an ISO string, returning a yyyy-mm-dd key */
function toDateKey(dateStr: string): string {
  return dateStr.slice(0, 10);
}

function toLocalMidnight(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** Format a Date as a human-readable string for the selected day header */
function formatSelectedDay(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month:   "long",
    day:     "numeric",
    year:    "numeric",
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

export function CalendarView({ leads }: CalendarViewProps) {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);

  // Build a map of dateKey -> Lead[] for all leads with appointments
  const appointmentMap = useMemo(() => {
    const map = new Map<string, Lead[]>();
    for (const lead of leads) {
      if (!lead.appointmentDate) continue;
      const key = toDateKey(lead.appointmentDate);
      const existing = map.get(key) ?? [];
      map.set(key, [...existing, lead]);
    }
    return map;
  }, [leads]);

  // Days that have at least one appointment (for dot modifiers)
  const appointmentDays: Date[] = useMemo(
    () => Array.from(appointmentMap.keys()).map(toLocalMidnight),
    [appointmentMap]
  );

  // Leads for the selected day
  const selectedKey = selectedDate
    ? `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, "0")}-${String(selectedDate.getDate()).padStart(2, "0")}`
    : null;
  const selectedLeads = selectedKey ? (appointmentMap.get(selectedKey) ?? []) : [];

  const hasAnyAppointments = appointmentMap.size > 0;

  return (
    <div className="space-y-5">
      {/* ── Empty state ───────────────────────────────────────────────────── */}
      {!hasAnyAppointments && (
        <div className="bg-white rounded-lg border border-[#e8ecf4] shadow-sm py-16 flex flex-col items-center gap-3 text-center">
          <CalendarDays className="h-10 w-10 text-[#5A6070]/30" />
          <p className="text-sm font-medium text-[#5A6070]">No appointments scheduled</p>
          <p className="text-xs text-[#5A6070]/50">
            Leads with an appointment date will appear here.
          </p>
        </div>
      )}

      {/* ── Calendar + day panel ──────────────────────────────────────────── */}
      {hasAnyAppointments && (
        <div className="flex flex-col lg:flex-row gap-5 items-start">
          {/* Calendar */}
          <div className="bg-white rounded-lg border border-[#e8ecf4] shadow-sm p-4 shrink-0 self-start">
            <DayPicker
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              modifiers={{ hasAppointment: appointmentDays }}
              modifiersClassNames={{
                hasAppointment: "rdp-day--has-appointment",
              }}
              styles={{
                root: { "--rdp-accent-color": "#E88B0C", "--rdp-accent-background-color": "#E88B0C1A" } as React.CSSProperties,
              }}
              footer={
                <style>{`
                  .rdp-day--has-appointment {
                    position: relative;
                  }
                  .rdp-day--has-appointment::after {
                    content: "";
                    position: absolute;
                    bottom: 3px;
                    left: 50%;
                    transform: translateX(-50%);
                    width: 5px;
                    height: 5px;
                    border-radius: 9999px;
                    background-color: #E88B0C;
                  }
                `}</style>
              }
            />
          </div>

          {/* Day panel */}
          <div className="flex-1 min-w-0">
            {selectedDate ? (
              <>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-[#0D1654]">
                    {formatSelectedDay(selectedDate)}
                  </h2>
                  <span
                    className={cn(
                      "text-xs font-medium px-2 py-0.5 rounded-full",
                      selectedLeads.length > 0
                        ? "bg-[#E88B0C]/10 text-[#E88B0C]"
                        : "bg-[#F4F6FB] text-[#5A6070]"
                    )}
                  >
                    {selectedLeads.length}{" "}
                    {selectedLeads.length === 1 ? "appointment" : "appointments"}
                  </span>
                </div>

                {selectedLeads.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {selectedLeads.map((lead) => (
                      <LeadCard key={lead.id} lead={lead} />
                    ))}
                  </div>
                ) : (
                  <div className="bg-white rounded-lg border border-[#e8ecf4] shadow-sm py-12 flex flex-col items-center gap-2 text-center">
                    <CalendarDays className="h-7 w-7 text-[#5A6070]/30" />
                    <p className="text-sm text-[#5A6070]/70">No appointments on this day</p>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white rounded-lg border border-[#e8ecf4] shadow-sm py-12 flex flex-col items-center gap-2 text-center">
                <CalendarDays className="h-7 w-7 text-[#5A6070]/30" />
                <p className="text-sm text-[#5A6070]/70">Select a day to see appointments</p>
                <p className="text-xs text-[#5A6070]/40">
                  Days with orange dots have scheduled appointments
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
