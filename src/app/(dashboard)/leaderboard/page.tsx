"use client";

import { useState, useCallback } from "react";
import { Trophy, RefreshCw, Users, User, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useLeaderboard } from "@/hooks/use-leaderboard";
import { MetricTabs } from "@/components/leaderboard/metric-tabs";
import { Podium } from "@/components/leaderboard/podium";
import { RankingTable } from "@/components/leaderboard/ranking-table";
import { KPICard } from "@/components/dashboard/kpi-card";
import { cn, formatCurrency, formatKw } from "@/lib/utils";
import type { LeaderboardMetric, LeaderboardView } from "@/types";

// ─── Month/year picker ────────────────────────────────────────────────────────

const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

interface MonthPickerProps {
  month: number;
  year: number;
  onChange: (month: number, year: number) => void;
}

function MonthPicker({ month, year, onChange }: MonthPickerProps) {
  const [open, setOpen] = useState(false);
  const now = new Date();

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-stone-200 rounded-lg text-sm font-medium text-stone-700 hover:border-stone-300 transition-colors shadow-sm"
      >
        {MONTH_NAMES[month - 1]} {year}
        <ChevronDown className="h-3.5 w-3.5 text-stone-400" />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.97 }}
              transition={{ duration: 0.12 }}
              className="absolute top-full left-0 mt-1 z-50 bg-white border border-stone-200 rounded-xl shadow-xl p-3 min-w-[200px]"
            >
              {/* Year controls */}
              <div className="flex items-center justify-between mb-2 pb-2 border-b border-stone-100">
                <button
                  onClick={() => onChange(month, year - 1)}
                  className="p-1 rounded hover:bg-stone-100 text-stone-500"
                >
                  ←
                </button>
                <span className="text-sm font-bold text-stone-800">{year}</span>
                <button
                  onClick={() => onChange(month, Math.min(year + 1, now.getFullYear()))}
                  disabled={year >= now.getFullYear()}
                  className="p-1 rounded hover:bg-stone-100 text-stone-500 disabled:opacity-30"
                >
                  →
                </button>
              </div>

              {/* Months grid */}
              <div className="grid grid-cols-3 gap-1">
                {MONTH_NAMES.map((name, idx) => {
                  const m = idx + 1;
                  const isFuture = year === now.getFullYear() && m > now.getMonth() + 1;
                  return (
                    <button
                      key={name}
                      disabled={isFuture}
                      onClick={() => {
                        onChange(m, year);
                        setOpen(false);
                      }}
                      className={cn(
                        "py-1.5 text-xs font-medium rounded-lg transition-colors",
                        m === month
                          ? "bg-amber-500 text-white"
                          : "text-stone-600 hover:bg-stone-100",
                        isFuture && "opacity-30 cursor-not-allowed"
                      )}
                    >
                      {name.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Source filter ────────────────────────────────────────────────────────────

const SOURCES = ["All Sources", "Canvassing", "Referral", "Digital", "Event", "Other"];

interface SourceFilterProps {
  value: string | undefined;
  onChange: (source: string | undefined) => void;
}

function SourceFilter({ value, onChange }: SourceFilterProps) {
  const [open, setOpen] = useState(false);
  const label = value ?? "All Sources";

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-stone-200 rounded-lg text-sm font-medium text-stone-700 hover:border-stone-300 transition-colors shadow-sm"
      >
        {label}
        <ChevronDown className="h-3.5 w-3.5 text-stone-400" />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.97 }}
              transition={{ duration: 0.12 }}
              className="absolute top-full left-0 mt-1 z-50 bg-white border border-stone-200 rounded-xl shadow-xl overflow-hidden min-w-[140px]"
            >
              {SOURCES.map((src) => (
                <button
                  key={src}
                  onClick={() => {
                    onChange(src === "All Sources" ? undefined : src);
                    setOpen(false);
                  }}
                  className={cn(
                    "w-full text-left px-4 py-2 text-sm transition-colors",
                    (src === "All Sources" && !value) || src === value
                      ? "bg-amber-50 text-amber-800 font-medium"
                      : "text-stone-700 hover:bg-stone-50"
                  )}
                >
                  {src}
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Skeleton loaders ─────────────────────────────────────────────────────────

function KPISkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="bg-white rounded-lg border border-stone-100 p-5 space-y-3">
          <div className="h-3 w-20 bg-stone-100 rounded animate-pulse" />
          <div className="h-8 w-16 bg-stone-100 rounded animate-pulse" />
          <div className="h-3 w-28 bg-stone-100 rounded animate-pulse" />
        </div>
      ))}
    </div>
  );
}

function PodiumSkeleton() {
  return (
    <div
      className="rounded-2xl flex items-end justify-center gap-3 px-6 py-8"
      style={{ background: "linear-gradient(160deg, #0F172A 0%, #1E293B 50%, #0F172A 100%)", minHeight: 320 }}
    >
      {[140, 180, 110].map((h, i) => (
        <div key={i} className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-white/10 animate-pulse" />
          <div className="w-24 rounded-t-xl bg-white/5 animate-pulse" style={{ height: h }} />
        </div>
      ))}
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-stone-100 overflow-hidden">
      <div className="border-b border-stone-100 bg-stone-50/60 h-10" />
      {[...Array(6)].map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3 border-b border-stone-50 last:border-0">
          <div className="w-6 h-4 bg-stone-100 rounded animate-pulse" />
          <div className="w-8 h-8 rounded-full bg-stone-100 animate-pulse" />
          <div className="flex-1 h-4 bg-stone-100 rounded animate-pulse max-w-[140px]" />
          {[...Array(5)].map((_, j) => (
            <div key={j} className="ml-auto w-14 h-4 bg-stone-100 rounded animate-pulse" />
          ))}
        </div>
      ))}
    </div>
  );
}

// ─── Error state ──────────────────────────────────────────────────────────────

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mb-4">
        <Trophy className="h-6 w-6 text-red-400" />
      </div>
      <p className="text-stone-700 font-medium mb-1">Failed to load leaderboard</p>
      <p className="text-sm text-stone-400 mb-4 max-w-sm">{message}</p>
      <button
        onClick={onRetry}
        className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium rounded-lg transition-colors"
      >
        <RefreshCw className="h-4 w-4" />
        Try Again
      </button>
    </div>
  );
}

// ─── Live indicator ───────────────────────────────────────────────────────────

function LiveIndicator({ isRefreshing }: { isRefreshing: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      <motion.span
        animate={{ opacity: isRefreshing ? [1, 0.3, 1] : 1 }}
        transition={{ repeat: isRefreshing ? Infinity : 0, duration: 0.8 }}
        className="w-1.5 h-1.5 rounded-full bg-emerald-500"
      />
      <span className="text-xs font-medium text-emerald-600">
        {isRefreshing ? "Updating..." : "Live"}
      </span>
    </div>
  );
}

// ─── LeaderboardPage ──────────────────────────────────────────────────────────

export default function LeaderboardPage() {
  const now = new Date();

  const [selectedMetric, setSelectedMetric] = useState<LeaderboardMetric>("deals");
  const [selectedView, setSelectedView] = useState<LeaderboardView>("individual");
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedSource, setSelectedSource] = useState<string | undefined>(undefined);

  const { data, isLoading, isError, error, isRefreshing, refresh } = useLeaderboard({
    month: selectedMonth,
    year: selectedYear,
    source: selectedSource,
    view: selectedView,
    metric: selectedMetric,
  });

  const handleMonthChange = useCallback((month: number, year: number) => {
    setSelectedMonth(month);
    setSelectedYear(year);
  }, []);

  const handleMetricChange = useCallback((metric: LeaderboardMetric) => {
    setSelectedMetric(metric);
  }, []);

  // Derived summary values
  const summary = data?.summary;
  const rankings = data?.rankings ?? [];
  const period = data?.period ?? `${MONTH_NAMES[selectedMonth - 1]} ${selectedYear}`;

  const avgCommission =
    rankings.length > 0
      ? rankings.reduce((s, r) => s + r.estimatedCommission, 0) / rankings.length
      : 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* ── Page header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5 mb-0.5">
            <Trophy className="h-6 w-6 text-amber-500 shrink-0" />
            <h1 className="text-2xl font-bold text-stone-900">Leaderboard</h1>
            <LiveIndicator isRefreshing={isRefreshing} />
          </div>
          <p className="text-sm text-stone-500 ml-9">
            {period}
            {summary && ` · ${summary.netDeals} deal${summary.netDeals !== 1 ? "s" : ""}`}
          </p>
        </div>

        {/* Controls row */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Month picker */}
          <MonthPicker
            month={selectedMonth}
            year={selectedYear}
            onChange={handleMonthChange}
          />

          {/* Source filter */}
          <SourceFilter value={selectedSource} onChange={setSelectedSource} />

          {/* Individual / Team toggle */}
          <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
            <button
              onClick={() => setSelectedView("individual")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                selectedView === "individual"
                  ? "bg-white text-stone-800 shadow-sm"
                  : "text-stone-500 hover:text-stone-700"
              )}
            >
              <User className="h-3.5 w-3.5" />
              Individual
            </button>
            <button
              onClick={() => setSelectedView("team")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                selectedView === "team"
                  ? "bg-white text-stone-800 shadow-sm"
                  : "text-stone-500 hover:text-stone-700"
              )}
            >
              <Users className="h-3.5 w-3.5" />
              Team
            </button>
          </div>

          {/* Manual refresh */}
          <button
            onClick={refresh}
            disabled={isRefreshing}
            className="p-2 rounded-lg bg-white border border-stone-200 text-stone-500 hover:text-stone-700 hover:border-stone-300 transition-colors shadow-sm disabled:opacity-50"
            title="Refresh data"
          >
            <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* ── Error state ───────────────────────────────────────────────────────── */}
      {isError && (
        <ErrorState
          message={error instanceof Error ? error.message : "Unknown error occurred"}
          onRetry={refresh}
        />
      )}

      {!isError && (
        <>
          {/* ── KPI cards ─────────────────────────────────────────────────────── */}
          {isLoading ? (
            <KPISkeleton />
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-4"
            >
              <KPICard
                label="Total Deals"
                value={summary?.totalDeals ?? 0}
                subValue={
                  summary
                    ? `${summary.netDeals} net · ${summary.cancelledDeals} cancelled`
                    : undefined
                }
                accentColor="amber"
              />
              <KPICard
                label="kW Sold"
                value={formatKw(summary?.totalKw)}
                subValue={
                  rankings.length > 0
                    ? `${(summary!.totalKw / rankings.length).toFixed(1)} kW avg`
                    : undefined
                }
                accentColor="blue"
              />
              <KPICard
                label="Revenue"
                value={formatCurrency(summary?.totalRevenue, { compact: true })}
                subValue={
                  summary?.avgRevenue
                    ? `${formatCurrency(summary.avgRevenue, { compact: true })} avg`
                    : undefined
                }
                accentColor="green"
              />
              <KPICard
                label="Est. Commission"
                value={formatCurrency(summary?.totalCommission, { compact: true })}
                subValue={
                  avgCommission
                    ? `${formatCurrency(avgCommission, { compact: true })} avg/rep`
                    : undefined
                }
                accentColor="amber"
              />
            </motion.div>
          )}

          {/* ── Metric tabs ───────────────────────────────────────────────────── */}
          <MetricTabs value={selectedMetric} onChange={handleMetricChange} />

          {/* ── Podium ────────────────────────────────────────────────────────── */}
          {isLoading ? (
            <PodiumSkeleton />
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={`${selectedMetric}-${selectedView}-${selectedMonth}-${selectedYear}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {rankings.length > 0 ? (
                  <Podium rankings={rankings} metric={selectedMetric} />
                ) : (
                  <div
                    className="rounded-2xl flex flex-col items-center justify-center py-20 text-center"
                    style={{
                      background: "linear-gradient(160deg, #0F172A 0%, #1E293B 50%, #0F172A 100%)",
                    }}
                  >
                    <Trophy className="h-12 w-12 text-white/20 mb-3" />
                    <p className="text-white/40 text-sm">No ranking data for this period</p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          )}

          {/* ── Full ranking table ────────────────────────────────────────────── */}
          {isLoading ? (
            <TableSkeleton />
          ) : rankings.length > 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
            >
              <RankingTable
                rankings={rankings}
                metric={selectedMetric}
                onMetricChange={handleMetricChange}
              />
            </motion.div>
          ) : null}
        </>
      )}
    </div>
  );
}

// Re-export for breadcrumb usage
export const dynamic = "force-dynamic";
