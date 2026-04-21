"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Users, List, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { LeadsStats } from "@/components/leads/leads-stats";
import { LeadsTable } from "@/components/leads/leads-table";
import { LeadsExportButton } from "@/components/leads/leads-export-button";
import { CalendarView } from "@/components/leads/calendar-view";
import type { Lead, PaginatedResponse } from "@/types";

// ─── Types ────────────────────────────────────────────────────────────────────

type View = "list" | "calendar";

// ─── Calendar data fetch ──────────────────────────────────────────────────────

async function fetchCalendarLeads(): Promise<Lead[]> {
  const qs = new URLSearchParams({
    pageSize:       "100",
    hasAppointment: "true",
  });
  const res = await fetch(`/api/leads?${qs.toString()}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? "Failed to fetch leads");
  }
  const json = (await res.json()) as PaginatedResponse<Lead>;
  return json.data;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LeadsPage() {
  const [view, setView] = useState<View>("list");

  const calendarQuery = useQuery({
    queryKey: ["leads-calendar"],
    queryFn:  fetchCalendarLeads,
    enabled:  view === "calendar",
    staleTime: 60_000,
  });

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2.5">
          <Users className="h-5 w-5 text-[#0D1654]" />
          <h1 className="text-2xl font-bold text-[#0D1654]">Leads</h1>
        </div>

        <div className="flex items-center gap-2">
          {/* List / Calendar toggle */}
          <div className="inline-flex rounded-md border border-[#e8ecf4] bg-white overflow-hidden shadow-sm">
            <button
              onClick={() => setView("list")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors",
                view === "list"
                  ? "bg-[#0D1654] text-white"
                  : "text-[#5A6070] hover:bg-[#F4F6FB] hover:text-[#0D1654]"
              )}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              onClick={() => setView("calendar")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border-l border-[#e8ecf4] transition-colors",
                view === "calendar"
                  ? "bg-[#0D1654] text-white"
                  : "text-[#5A6070] hover:bg-[#F4F6FB] hover:text-[#0D1654]"
              )}
            >
              <Calendar className="h-3.5 w-3.5" />
              Calendar
            </button>
          </div>

          <LeadsExportButton />
        </div>
      </div>

      {/* ── List view ─────────────────────────────────────────────────────── */}
      {view === "list" && (
        <>
          <LeadsStats />
          <LeadsTable />
        </>
      )}

      {/* ── Calendar view ─────────────────────────────────────────────────── */}
      {view === "calendar" && (
        <>
          {calendarQuery.isLoading && (
            <div className="bg-white rounded-lg border border-[#e8ecf4] shadow-sm py-16 flex items-center justify-center">
              <p className="text-sm text-[#5A6070]/60 animate-pulse">Loading appointments…</p>
            </div>
          )}
          {calendarQuery.isError && (
            <div className="bg-red-50 rounded-lg border border-red-100 px-4 py-3 text-sm text-red-700">
              <span className="font-semibold">Error: </span>
              {calendarQuery.error instanceof Error
                ? calendarQuery.error.message
                : "Failed to load appointments"}
            </div>
          )}
          {calendarQuery.data && (
            <CalendarView leads={calendarQuery.data} />
          )}
        </>
      )}
    </div>
  );
}
