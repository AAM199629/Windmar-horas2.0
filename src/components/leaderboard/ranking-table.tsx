"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import { cn, getInitials, formatCurrency, formatKw, formatDollarPerWatt } from "@/lib/utils";
import type { LeaderboardMetric, LeaderboardRanking } from "@/types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const MEDALS: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

type SortDir = "asc" | "desc" | null;
type SortKey = LeaderboardMetric | "name";

interface SortState {
  key: SortKey;
  dir: SortDir;
}

function sortRankings(
  rankings: LeaderboardRanking[],
  sort: SortState
): LeaderboardRanking[] {
  if (!sort.dir) return rankings; // use API order (already sorted by metric)

  return [...rankings].sort((a, b) => {
    let comparison = 0;

    switch (sort.key) {
      case "name":
        comparison = a.name.localeCompare(b.name);
        break;
      case "deals":
        comparison = a.deals - b.deals;
        break;
      case "kw":
        comparison = a.kw - b.kw;
        break;
      case "revenue":
        comparison = a.revenue - b.revenue;
        break;
      case "commission":
        comparison = a.estimatedCommission - b.estimatedCommission;
        break;
      case "avg_dollar_per_watt":
        comparison = a.dollarPerWatt - b.dollarPerWatt;
        break;
      default:
        comparison = a.rank - b.rank;
    }

    return sort.dir === "desc" ? -comparison : comparison;
  });
}

// ─── Sort icon ────────────────────────────────────────────────────────────────

function SortIcon({ dir }: { dir: SortDir }) {
  if (dir === "asc")  return <ChevronUp className="h-3 w-3 text-amber-500" />;
  if (dir === "desc") return <ChevronDown className="h-3 w-3 text-amber-500" />;
  return <ChevronsUpDown className="h-3 w-3 text-stone-400 opacity-0 group-hover:opacity-100 transition-opacity" />;
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

function RepAvatar({ ranking }: { ranking: LeaderboardRanking }) {
  const initials = ranking.initials || getInitials(ranking.name);
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold text-white overflow-hidden border border-white/10"
        style={{
          background:
            ranking.rank === 1
              ? "linear-gradient(135deg, #F59E0B, #D97706)"
              : ranking.rank === 2
              ? "linear-gradient(135deg, #94A3B8, #64748B)"
              : ranking.rank === 3
              ? "linear-gradient(135deg, #CD7F32, #A0522D)"
              : "linear-gradient(135deg, #78716C, #57534E)",
        }}
      >
        {ranking.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ranking.avatarUrl} alt={ranking.name} className="w-full h-full object-cover" />
        ) : (
          <span>{initials}</span>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-stone-900 truncate">{ranking.name}</p>
        {ranking.teamName && (
          <p className="text-xs text-stone-400 truncate">{ranking.teamName}</p>
        )}
      </div>
    </div>
  );
}

// ─── Column header ────────────────────────────────────────────────────────────

interface ColHeaderProps {
  label: string;
  sortKey: SortKey;
  currentSort: SortState;
  metric?: LeaderboardMetric;
  onSort: (key: SortKey) => void;
  onMetricChange?: (m: LeaderboardMetric) => void;
  activeMetric: LeaderboardMetric;
  align?: "left" | "right";
}

function ColHeader({
  label,
  sortKey,
  currentSort,
  onSort,
  activeMetric,
  align = "right",
}: ColHeaderProps) {
  const isActive = currentSort.key === sortKey;

  return (
    <th
      className={cn(
        "py-2.5 px-3 text-xs font-semibold text-stone-500 uppercase tracking-wide whitespace-nowrap group cursor-pointer select-none",
        align === "left" ? "text-left" : "text-right"
      )}
      onClick={() => onSort(sortKey)}
    >
      <span
        className={cn(
          "inline-flex items-center gap-1",
          align === "right" && "flex-row-reverse",
          isActive && "text-amber-600",
          // amber underline for active sort metric
          sortKey === activeMetric &&
            "border-b-2 border-amber-400 pb-0.5"
        )}
      >
        {label}
        <SortIcon dir={isActive ? currentSort.dir : null} />
      </span>
    </th>
  );
}

// ─── RankingTable ──────────────────────────────────────────────────────────────

interface RankingTableProps {
  rankings: LeaderboardRanking[];
  metric: LeaderboardMetric;
  onMetricChange: (m: LeaderboardMetric) => void;
}

export function RankingTable({ rankings, metric, onMetricChange }: RankingTableProps) {
  const [sort, setSort] = useState<SortState>({ key: metric, dir: "desc" });

  function handleSort(key: SortKey) {
    setSort((prev) => {
      if (prev.key !== key) return { key, dir: "desc" };
      if (prev.dir === "desc") return { key, dir: "asc" };
      return { key, dir: null }; // reset to API order
    });

    // Also update the primary metric when clicking a metric column
    if (key !== "name" && key !== "deals") {
      onMetricChange(key as LeaderboardMetric);
    } else if (key === "deals") {
      onMetricChange("deals");
    }
  }

  const sorted = sortRankings(rankings, sort);

  return (
    <div className="bg-white rounded-xl border border-stone-100 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-stone-100 bg-stone-50/60">
              <th className="py-2.5 px-3 text-left text-xs font-semibold text-stone-500 uppercase tracking-wide w-10">
                #
              </th>
              <ColHeader
                label="Rep"
                sortKey="name"
                currentSort={sort}
                onSort={handleSort}
                activeMetric={metric}
                align="left"
                onMetricChange={onMetricChange}
              />
              <ColHeader
                label="Deals"
                sortKey="deals"
                currentSort={sort}
                onSort={handleSort}
                activeMetric={metric}
                onMetricChange={onMetricChange}
              />
              <ColHeader
                label="kW"
                sortKey="kw"
                currentSort={sort}
                onSort={handleSort}
                activeMetric={metric}
                onMetricChange={onMetricChange}
              />
              <ColHeader
                label="Revenue"
                sortKey="revenue"
                currentSort={sort}
                onSort={handleSort}
                activeMetric={metric}
                onMetricChange={onMetricChange}
              />
              <ColHeader
                label="Est. Comm"
                sortKey="commission"
                currentSort={sort}
                onSort={handleSort}
                activeMetric={metric}
                onMetricChange={onMetricChange}
              />
              <ColHeader
                label="$/W"
                sortKey="avg_dollar_per_watt"
                currentSort={sort}
                onSort={handleSort}
                activeMetric={metric}
                onMetricChange={onMetricChange}
              />
            </tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false}>
              {sorted.map((ranking, idx) => {
                const medal = MEDALS[ranking.rank];
                const isTop3 = ranking.rank <= 3;
                const isFirst = ranking.rank === 1;

                return (
                  <motion.tr
                    key={ranking.userId}
                    layoutId={`row-${ranking.userId}`}
                    layout
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{
                      layout: { type: "spring", stiffness: 300, damping: 30 },
                      opacity: { duration: 0.15 },
                      delay: idx * 0.03,
                    }}
                    className={cn(
                      "border-b border-stone-50 last:border-0 cursor-pointer transition-colors duration-100",
                      "hover:bg-stone-50",
                      isFirst && "bg-amber-50/40 hover:bg-amber-50/70"
                    )}
                  >
                    {/* Rank # */}
                    <td className="py-3 px-3 text-sm font-medium text-stone-500 w-10">
                      {medal ? (
                        <span className="text-base leading-none">{medal}</span>
                      ) : (
                        <span className="text-stone-400">{ranking.rank}</span>
                      )}
                    </td>

                    {/* Rep */}
                    <td className="py-3 px-3">
                      <RepAvatar ranking={ranking} />
                    </td>

                    {/* Deals */}
                    <td className="py-3 px-3 text-right">
                      <span
                        className={cn(
                          "text-sm font-semibold",
                          metric === "deals" && isTop3
                            ? "text-amber-600"
                            : "text-stone-800"
                        )}
                      >
                        {ranking.deals}
                      </span>
                      {ranking.cancelledDeals > 0 && (
                        <span className="block text-[10px] text-stone-400">
                          {ranking.cancelledDeals} cancel
                        </span>
                      )}
                    </td>

                    {/* kW */}
                    <td className="py-3 px-3 text-right">
                      <span
                        className={cn(
                          "text-sm",
                          metric === "kw" && isTop3
                            ? "font-semibold text-amber-600"
                            : "text-stone-600"
                        )}
                      >
                        {ranking.kw.toFixed(2)}
                      </span>
                    </td>

                    {/* Revenue */}
                    <td className="py-3 px-3 text-right">
                      <span
                        className={cn(
                          "text-sm",
                          metric === "revenue" && isTop3
                            ? "font-semibold text-amber-600"
                            : "text-stone-600"
                        )}
                      >
                        {formatCurrency(ranking.revenue, { compact: true })}
                      </span>
                    </td>

                    {/* Est. Commission */}
                    <td className="py-3 px-3 text-right">
                      <span
                        className={cn(
                          "text-sm font-semibold",
                          metric === "commission" && isTop3
                            ? "text-amber-600"
                            : "text-amber-500"
                        )}
                      >
                        {formatCurrency(ranking.estimatedCommission, { compact: true })}
                      </span>
                    </td>

                    {/* $/W */}
                    <td className="py-3 px-3 text-right">
                      <span
                        className={cn(
                          "text-sm",
                          metric === "avg_dollar_per_watt" && isTop3
                            ? "font-semibold text-amber-600"
                            : "text-stone-500"
                        )}
                      >
                        {formatDollarPerWatt(ranking.dollarPerWatt)}
                      </span>
                    </td>
                  </motion.tr>
                );
              })}
            </AnimatePresence>

            {/* Empty state */}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={7} className="py-16 text-center text-stone-400 text-sm">
                  No ranking data for this period.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
