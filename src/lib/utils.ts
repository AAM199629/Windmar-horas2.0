import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// ─── Tailwind class merger (shadcn/ui standard) ───────────────────────────────

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Currency ─────────────────────────────────────────────────────────────────

export function formatCurrency(
  value: number | null | undefined,
  opts: { compact?: boolean } = {}
): string {
  if (value === null || value === undefined) return "$—";
  if (opts.compact) {
    if (Math.abs(value) >= 1_000_000)
      return `$${(value / 1_000_000).toFixed(1)}M`;
    if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

// ─── kW formatting ────────────────────────────────────────────────────────────

export function formatKw(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `${value.toFixed(2)} kW`;
}

export function formatDollarPerWatt(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `$${value.toFixed(2)}/W`;
}

// ─── Date ─────────────────────────────────────────────────────────────────────

export function formatDate(
  date: string | Date | null | undefined,
  opts: { short?: boolean } = {}
): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (opts.short) {
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  }
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatMonthYear(date: string | Date | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

export function daysSince(date: string | Date | null | undefined): number {
  if (!date) return 0;
  const d = typeof date === "string" ? new Date(date) : date;
  return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
}

// ─── Initials ─────────────────────────────────────────────────────────────────

export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join("");
}

// ─── Deal/Lead helpers ────────────────────────────────────────────────────────

export function isStuckDeal(stageChangedAt: string | Date | null | undefined): boolean {
  return daysSince(stageChangedAt) > 21;
}

// ─── Commission calculation ───────────────────────────────────────────────────

const SOLAR_TIERS = [
  { maxKw: 8, ratePerWatt: 0.6 },
  { maxKw: 12, ratePerWatt: 0.55 },
  { maxKw: Infinity, ratePerWatt: 0.5 },
] as const;

export function calcSolarCommission(systemSizeKw: number): number {
  const tier = SOLAR_TIERS.find((t) => systemSizeKw <= t.maxKw);
  const rate = tier?.ratePerWatt ?? 0.5;
  return systemSizeKw * 1000 * rate;
}

export function calcBatteryCommission(batteryCount: number): number {
  return batteryCount * 500;
}
