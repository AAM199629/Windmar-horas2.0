/**
 * P1 — Leaderboard date range / period filter tests
 * All tests use fixed date: 2026-04-15
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ─── Inline resolveRange (mirrors src/app/api/leaderboard/route.ts) ───────────
// We duplicate here so tests are self-contained and don't import Next.js server modules.

type PeriodType =
  | "this_month"
  | "last_month"
  | "3m"
  | "6m"
  | "ytd"
  | "all_time"
  | "custom";

interface RangeParams {
  period?: PeriodType;
  month?: number;
  year?: number;
  startDate?: string;
  endDate?: string;
}

interface DateRange {
  startDate: Date;
  endDate: Date;
  label: string;
}

function fmtLabel(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

function resolveRange(params: RangeParams): DateRange {
  const now = new Date();
  const year = params.year ?? now.getUTCFullYear();
  const month = params.month ?? now.getUTCMonth() + 1;

  if (params.period) {
    switch (params.period) {
      case "this_month": {
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
        const end   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1);
        return { startDate: start, endDate: end, label: fmtLabel(start) };
      }
      case "last_month": {
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
        const end   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) - 1);
        return { startDate: start, endDate: end, label: fmtLabel(start) };
      }
      case "3m": {
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 1));
        const end   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1);
        return { startDate: start, endDate: end, label: "Last 3 Months" };
      }
      case "6m": {
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
        const end   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1);
        return { startDate: start, endDate: end, label: "Last 6 Months" };
      }
      case "ytd": {
        const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
        return { startDate: start, endDate: now, label: `YTD ${now.getUTCFullYear()}` };
      }
      case "all_time": {
        return {
          startDate: new Date(Date.UTC(2000, 0, 1)),
          endDate:   new Date(Date.UTC(2099, 11, 31)),
          label: "All Time",
        };
      }
      case "custom": {
        if (!params.startDate || !params.endDate) {
          throw new Error("startDate and endDate are required for custom period");
        }
        // Parse date-only strings as UTC midnight to avoid local-timezone shift
        const [sy, sm, sd] = params.startDate.split("-").map(Number);
        const [ey, em, ed] = params.endDate.split("-").map(Number);
        const start = new Date(Date.UTC(sy, sm - 1, sd));
        const end   = new Date(Date.UTC(ey, em - 1, ed));
        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
          throw new Error("Invalid startDate or endDate");
        }
        return { startDate: start, endDate: end, label: "Custom Range" };
      }
    }
  }

  // Default: month + year
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end   = new Date(Date.UTC(year, month, 1) - 1);
  return { startDate: start, endDate: end, label: fmtLabel(start) };
}

// ─── Fixed test date: 2026-04-15 ─────────────────────────────────────────────

// April 15, 2026 at noon UTC (avoids timezone edge cases in test assertions)
const FIXED_DATE = new Date("2026-04-15T12:00:00.000Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(FIXED_DATE);
});

afterEach(() => {
  vi.useRealTimers();
});

// ─── Helper ───────────────────────────────────────────────────────────────────

function ymd(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

// ─── period: "this_month" ─────────────────────────────────────────────────────

describe('period: "this_month" (fixed date 2026-04-15)', () => {
  it("startDate is 2026-04-01", () => {
    const range = resolveRange({ period: "this_month" });
    expect(ymd(range.startDate)).toBe("2026-04-01");
  });

  it("endDate is 2026-04-30", () => {
    const range = resolveRange({ period: "this_month" });
    expect(ymd(range.endDate)).toBe("2026-04-30");
  });
});

// ─── period: "last_month" ─────────────────────────────────────────────────────

describe('period: "last_month" (fixed date 2026-04-15)', () => {
  it("startDate is 2026-03-01", () => {
    const range = resolveRange({ period: "last_month" });
    expect(ymd(range.startDate)).toBe("2026-03-01");
  });

  it("endDate is 2026-03-31", () => {
    const range = resolveRange({ period: "last_month" });
    expect(ymd(range.endDate)).toBe("2026-03-31");
  });
});

// ─── period: "3m" ─────────────────────────────────────────────────────────────

describe('period: "3m" (fixed date 2026-04-15)', () => {
  it("startDate is 2026-02-01 (3 months back: Apr, Mar, Feb)", () => {
    const range = resolveRange({ period: "3m" });
    expect(ymd(range.startDate)).toBe("2026-02-01");
  });

  it("endDate is 2026-04-30", () => {
    const range = resolveRange({ period: "3m" });
    expect(ymd(range.endDate)).toBe("2026-04-30");
  });
});

// ─── period: "6m" ─────────────────────────────────────────────────────────────

describe('period: "6m" (fixed date 2026-04-15)', () => {
  it("startDate is 2025-11-01 (6 months back from April 2026)", () => {
    const range = resolveRange({ period: "6m" });
    expect(ymd(range.startDate)).toBe("2025-11-01");
  });

  it("endDate is 2026-04-30", () => {
    const range = resolveRange({ period: "6m" });
    expect(ymd(range.endDate)).toBe("2026-04-30");
  });
});

// ─── period: "ytd" ───────────────────────────────────────────────────────────

describe('period: "ytd" (fixed date 2026-04-15)', () => {
  it("startDate is 2026-01-01", () => {
    const range = resolveRange({ period: "ytd" });
    expect(ymd(range.startDate)).toBe("2026-01-01");
  });

  it("endDate is today (2026-04-15)", () => {
    const range = resolveRange({ period: "ytd" });
    expect(ymd(range.endDate)).toBe("2026-04-15");
  });
});

// ─── period: "all_time" ───────────────────────────────────────────────────────

describe('period: "all_time"', () => {
  it("startDate is very far in the past (year 2000)", () => {
    const range = resolveRange({ period: "all_time" });
    expect(range.startDate.getFullYear()).toBeLessThanOrEqual(2000);
  });

  it("endDate is very far in the future (year 2099)", () => {
    const range = resolveRange({ period: "all_time" });
    expect(range.endDate.getFullYear()).toBeGreaterThanOrEqual(2099);
  });
});

// ─── period: "custom" ────────────────────────────────────────────────────────

describe('period: "custom"', () => {
  it("returns the exact startDate and endDate provided", () => {
    const range = resolveRange({
      period: "custom",
      startDate: "2026-01-01",
      endDate: "2026-03-31",
    });
    expect(ymd(range.startDate)).toBe("2026-01-01");
    expect(ymd(range.endDate)).toBe("2026-03-31");
  });

  it('throws an Error when period is "custom" but startDate is missing', () => {
    expect(() =>
      resolveRange({ period: "custom", endDate: "2026-03-31" })
    ).toThrowError("startDate and endDate are required for custom period");
  });

  it('throws an Error when period is "custom" but endDate is missing', () => {
    expect(() =>
      resolveRange({ period: "custom", startDate: "2026-01-01" })
    ).toThrowError("startDate and endDate are required for custom period");
  });

  it('throws an Error when period is "custom" and both dates are missing', () => {
    expect(() => resolveRange({ period: "custom" })).toThrowError();
  });

  it("label is 'Custom Range'", () => {
    const range = resolveRange({
      period: "custom",
      startDate: "2026-01-01",
      endDate: "2026-03-31",
    });
    expect(range.label).toBe("Custom Range");
  });
});

// ─── Default (month + year) fallback ─────────────────────────────────────────

describe("Default fallback (no period, explicit month + year)", () => {
  it("month=1, year=2026 → startDate=2026-01-01, endDate=2026-01-31", () => {
    const range = resolveRange({ month: 1, year: 2026 });
    expect(ymd(range.startDate)).toBe("2026-01-01");
    expect(ymd(range.endDate)).toBe("2026-01-31");
  });

  it("month=12, year=2025 → startDate=2025-12-01, endDate=2025-12-31", () => {
    const range = resolveRange({ month: 12, year: 2025 });
    expect(ymd(range.startDate)).toBe("2025-12-01");
    expect(ymd(range.endDate)).toBe("2025-12-31");
  });
});
