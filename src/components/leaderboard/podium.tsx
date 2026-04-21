"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring, animate } from "framer-motion";
import { cn, getInitials, formatCurrency, formatKw, formatDollarPerWatt } from "@/lib/utils";
import type { LeaderboardMetric, LeaderboardRanking } from "@/types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getMetricValue(r: LeaderboardRanking, metric: LeaderboardMetric): number {
  switch (metric) {
    case "deals":             return r.deals;
    case "kw":                return r.kw;
    case "revenue":           return r.revenue;
    case "commission":        return r.estimatedCommission;
    case "avg_dollar_per_watt": return r.dollarPerWatt;
    default:                  return r.deals;
  }
}

function formatMetricValue(value: number, metric: LeaderboardMetric): string {
  switch (metric) {
    case "deals":             return `${value} deal${value !== 1 ? "s" : ""}`;
    case "kw":                return formatKw(value);
    case "revenue":           return formatCurrency(value, { compact: true });
    case "commission":        return formatCurrency(value, { compact: true });
    case "avg_dollar_per_watt": return formatDollarPerWatt(value);
    default:                  return String(value);
  }
}

// ─── Animated number ──────────────────────────────────────────────────────────

function AnimatedNumber({
  value,
  metric,
}: {
  value: number;
  metric: LeaderboardMetric;
}) {
  const motionVal = useMotionValue(0);
  const spring = useSpring(motionVal, { stiffness: 60, damping: 15 });
  const displayRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const controls = animate(motionVal, value, {
      duration: 1.2,
      ease: "easeOut",
    });

    const unsubscribe = spring.on("change", (v) => {
      if (displayRef.current) {
        displayRef.current.textContent = formatMetricValue(
          metric === "deals" ? Math.round(v) : Math.round(v * 100) / 100,
          metric
        );
      }
    });

    return () => {
      controls.stop();
      unsubscribe();
    };
  }, [value, metric, motionVal, spring]);

  return <span ref={displayRef}>{formatMetricValue(value, metric)}</span>;
}

// ─── Podium column heights ─────────────────────────────────────────────────────

const COLUMN_HEIGHTS = {
  1: 180, // 1st place (center, tallest)
  2: 140, // 2nd place (left)
  3: 110, // 3rd place (right)
} as const;

const COLUMN_ORDER = [2, 1, 3] as const; // left → center → right display order

// ─── Single column ────────────────────────────────────────────────────────────

interface PodiumColumnProps {
  ranking: LeaderboardRanking;
  metric: LeaderboardMetric;
  position: 1 | 2 | 3;
  delay: number;
}

function PodiumColumn({ ranking, metric, position, delay }: PodiumColumnProps) {
  const isFirst = position === 1;
  const initials = ranking.initials || getInitials(ranking.name);
  const platformHeight = COLUMN_HEIGHTS[position];
  const metricValue = getMetricValue(ranking, metric);

  const medals = { 1: "🥇", 2: "🥈", 3: "🥉" } as const;

  return (
    <motion.div
      key={`${ranking.userId}-${metric}`}
      layout
      layoutId={`podium-col-${ranking.userId}`}
      initial={{ opacity: 0, y: 60, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 40, scale: 0.85 }}
      transition={{
        type: "spring",
        stiffness: 200,
        damping: 22,
        delay,
      }}
      className="flex flex-col items-center"
    >
      {/* Crown above 1st */}
      {isFirst && (
        <motion.div
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 15, delay: delay + 0.3 }}
          className="text-2xl mb-1 select-none"
        >
          👑
        </motion.div>
      )}

      {/* Avatar */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{
          type: "spring",
          stiffness: 200,
          damping: 20,
          delay: delay + 0.1,
        }}
        className={cn(
          "relative rounded-full flex items-center justify-center font-bold text-white shrink-0 overflow-hidden",
          isFirst
            ? "w-16 h-16 border-2 border-amber-400 shadow-lg shadow-amber-400/30 text-lg"
            : "w-12 h-12 border-2 border-white/20 text-sm"
        )}
        style={{
          background: isFirst
            ? "linear-gradient(135deg, #F59E0B, #D97706)"
            : position === 2
            ? "linear-gradient(135deg, #94A3B8, #64748B)"
            : "linear-gradient(135deg, #CD7F32, #A0522D)",
        }}
      >
        {ranking.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ranking.avatarUrl}
            alt={ranking.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{initials}</span>
        )}
      </motion.div>

      {/* Name */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: delay + 0.2 }}
        className={cn(
          "mt-2 font-semibold text-white text-center leading-tight truncate max-w-[100px]",
          isFirst ? "text-sm" : "text-xs"
        )}
        title={ranking.name}
      >
        {ranking.name.split(" ").map((n) => n[0]).join(".")}
        {" "}
        {ranking.name.split(" ").slice(-1)[0]}
      </motion.p>

      {/* Metric value */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: delay + 0.25 }}
        className={cn(
          "font-bold text-amber-400 text-center",
          isFirst ? "text-xl mt-0.5" : "text-base mt-0.5"
        )}
      >
        <AnimatedNumber value={metricValue} metric={metric} />
      </motion.p>

      {/* Platform / pedestal */}
      <motion.div
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{
          type: "spring",
          stiffness: 150,
          damping: 20,
          delay: delay + 0.05,
        }}
        style={{
          height: platformHeight,
          transformOrigin: "bottom",
          background: isFirst
            ? "linear-gradient(180deg, rgba(245,158,11,0.25) 0%, rgba(245,158,11,0.08) 100%)"
            : "rgba(255,255,255,0.05)",
        }}
        className={cn(
          "w-24 mt-3 rounded-t-xl relative border-t",
          isFirst
            ? "border-amber-400/40"
            : "border-white/10"
        )}
      >
        {/* Medal badge */}
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="text-base select-none">{medals[position]}</span>
        </div>

        {/* Rank number at bottom of platform */}
        <div className="absolute bottom-3 left-0 right-0 flex justify-center">
          <span
            className={cn(
              "text-2xl font-black",
              isFirst ? "text-amber-400/40" : "text-white/10"
            )}
          >
            {position}
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Podium ───────────────────────────────────────────────────────────────────

interface PodiumProps {
  rankings: LeaderboardRanking[];
  metric: LeaderboardMetric;
}

export function Podium({ rankings, metric }: PodiumProps) {
  const top3 = rankings.slice(0, 3);

  // Ensure we have at least placeholder spots
  const byRank: Record<number, LeaderboardRanking | undefined> = {
    1: top3.find((r) => r.rank === 1),
    2: top3.find((r) => r.rank === 2),
    3: top3.find((r) => r.rank === 3),
  };

  return (
    <div
      className="relative rounded-2xl overflow-hidden"
      style={{
        background: "linear-gradient(160deg, #0F172A 0%, #1E293B 50%, #0F172A 100%)",
      }}
    >
      {/* Subtle noise texture overlay */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Glow behind 1st place */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 rounded-full bg-amber-400/5 blur-3xl pointer-events-none" />

      {/* Stars / dots background effect */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white/10"
            style={{
              width: Math.random() * 2 + 1,
              height: Math.random() * 2 + 1,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 60}%`,
              opacity: Math.random() * 0.4 + 0.1,
            }}
          />
        ))}
      </div>

      {/* Header label */}
      <div className="relative px-6 pt-6 pb-2 text-center">
        <p className="text-xs font-semibold text-white/30 uppercase tracking-widest">
          Top Performers
        </p>
      </div>

      {/* Podium columns — order: 2nd · 1st · 3rd */}
      <div className="relative flex items-end justify-center gap-3 px-6 pb-0">
        <AnimatePresence mode="popLayout">
          {COLUMN_ORDER.map((position, displayIdx) => {
            const ranking = byRank[position];
            if (!ranking) {
              // Empty placeholder column
              return (
                <div
                  key={`empty-${position}`}
                  className="flex flex-col items-center"
                  style={{ minWidth: 96 }}
                >
                  <div
                    className="w-24 mt-3 rounded-t-xl border-t border-white/5 bg-white/[0.02]"
                    style={{ height: COLUMN_HEIGHTS[position] }}
                  />
                </div>
              );
            }
            return (
              <PodiumColumn
                key={`${ranking.userId}-${metric}`}
                ranking={ranking}
                metric={metric}
                position={position}
                delay={displayIdx * 0.08}
              />
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

