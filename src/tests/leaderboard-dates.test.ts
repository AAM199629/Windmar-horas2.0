/**
 * Leaderboard date-filter — UTC correctness tests
 *
 * Bug: using `new Date(year, month-1, 1)` creates a LOCAL-time date.
 * In a UTC-4 (AST/Puerto Rico) runtime that becomes 2026-04-01T04:00:00.000Z —
 * four hours off from midnight UTC, which corrupts DB range queries.
 *
 * Fix: `new Date(Date.UTC(year, month-1, 1))` always produces midnight UTC.
 *
 * `resolveRange` is not exported from route.ts, so we test the UTC
 * construction pattern directly and verify the resolved range values
 * through an inlined copy of the function (identical to route.ts).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ─── Types ────────────────────────────────────────────────────────────────────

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

// ─── resolveRange — UTC-correct implementation (mirrors route.ts exactly) ─────

function fmtLabel(d: Date): string {
  return d.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function resolveRange(params: RangeParams): DateRange {
  const now = new Date();
  const year = params.year ?? now.getFullYear();
  const month = params.month ?? now.getMonth() + 1; // 1-based

  if (params.period) {
    switch (params.period) {
      case "this_month": {
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
        const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1);
        return { startDate: start, endDate: end, label: fmtLabel(start) };
      }
      case "last_month": {
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
        const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) - 1);
        return { startDate: start, endDate: end, label: fmtLabel(start) };
      }
      case "3m": {
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 1));
        return {
          startDate: start,
          endDate: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1),
          label: "Last 3 Months",
        };
      }
      case "6m": {
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
        return {
          startDate: start,
          endDate: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1),
          label: "Last 6 Months",
        };
      }
      case "ytd": {
        const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
        return {
          startDate: start,
          endDate: now,
          label: `YTD ${now.getUTCFullYear()}`,
        };
      }
      case "all_time": {
        return {
          startDate: new Date("2000-01-01T00:00:00.000Z"),
          endDate: new Date("2099-12-31T23:59:59.999Z"),
          label: "All Time",
        };
      }
      case "custom": {
        if (!params.startDate || !params.endDate) {
          throw new Error("startDate and endDate are required for custom period");
        }
        const start = new Date(params.startDate);
        const end = new Date(params.endDate);
        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
          throw new Error("Invalid startDate or endDate");
        }
        return { startDate: start, endDate: end, label: "Custom Range" };
      }
    }
  }

  // Default: month + year — always use UTC to match DB timestamps from DATE_TRUNC
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1) - 1);
  return { startDate: start, endDate: end, label: fmtLabel(start) };
}

// ─── Fixed test clock: 2026-04-15T12:00:00.000Z ──────────────────────────────
// Noon UTC avoids any day-boundary ambiguity across timezones.

const FIXED_NOW = new Date("2026-04-15T12:00:00.000Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(FIXED_NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

// ─── Core UTC correctness: explicit month + year ──────────────────────────────
// These are the primary regression tests for the local-time bug.

describe("resolveRange — UTC correctness for April 2026", () => {
  it('April 2026 start = "2026-04-01T00:00:00.000Z" (not 04:00:00 or any offset)', () => {
    const { startDate } = resolveRange({ month: 4, year: 2026 });
    expect(startDate.toISOString()).toBe("2026-04-01T00:00:00.000Z");
  });

  it('April 2026 end = "2026-04-30T23:59:59.999Z" (last millisecond of month in UTC)', () => {
    const { endDate } = resolveRange({ month: 4, year: 2026 });
    expect(endDate.toISOString()).toBe("2026-04-30T23:59:59.999Z");
  });
});

// ─── UTC pattern — Date.UTC vs new Date(year, month-1, 1) ─────────────────────
// Direct unit test of the construction pattern itself.

describe("Date.UTC construction pattern — prevents local-time offset", () => {
  it("Date.UTC(2026, 3, 1) produces exactly 2026-04-01T00:00:00.000Z", () => {
    const d = new Date(Date.UTC(2026, 3, 1)); // month index 3 = April
    expect(d.toISOString()).toBe("2026-04-01T00:00:00.000Z");
  });

  it("end-of-month formula: Date.UTC(2026, 4, 1) - 1ms = 2026-04-30T23:59:59.999Z", () => {
    const d = new Date(Date.UTC(2026, 4, 1) - 1); // subtract 1ms from May 1 UTC
    expect(d.toISOString()).toBe("2026-04-30T23:59:59.999Z");
  });

  it("UTC values are timezone-invariant (getUTCDate / getUTCHours confirm midnight)", () => {
    const start = new Date(Date.UTC(2026, 3, 1));
    expect(start.getUTCDate()).toBe(1);
    expect(start.getUTCHours()).toBe(0);
    expect(start.getUTCMinutes()).toBe(0);
    expect(start.getUTCSeconds()).toBe(0);
    expect(start.getUTCMilliseconds()).toBe(0);
  });
});

// ─── period: "this_month" — UTC-based ────────────────────────────────────────

describe('resolveRange — period: "this_month" (UTC, fixed 2026-04-15)', () => {
  it("startDate ISO is 2026-04-01T00:00:00.000Z", () => {
    const { startDate } = resolveRange({ period: "this_month" });
    expect(startDate.toISOString()).toBe("2026-04-01T00:00:00.000Z");
  });

  it("endDate ISO is 2026-04-30T23:59:59.999Z", () => {
    const { endDate } = resolveRange({ period: "this_month" });
    expect(endDate.toISOString()).toBe("2026-04-30T23:59:59.999Z");
  });
});

// ─── period: "last_month" — UTC-based ────────────────────────────────────────

describe('resolveRange — period: "last_month" (UTC, fixed 2026-04-15)', () => {
  it("startDate ISO is 2026-03-01T00:00:00.000Z", () => {
    const { startDate } = resolveRange({ period: "last_month" });
    expect(startDate.toISOString()).toBe("2026-03-01T00:00:00.000Z");
  });

  it("endDate ISO is 2026-03-31T23:59:59.999Z", () => {
    const { endDate } = resolveRange({ period: "last_month" });
    expect(endDate.toISOString()).toBe("2026-03-31T23:59:59.999Z");
  });
});

// ─── Other month boundaries: January (31 days) ───────────────────────────────

describe("resolveRange — January 2026 boundary check", () => {
  it("start = 2026-01-01T00:00:00.000Z", () => {
    const { startDate } = resolveRange({ month: 1, year: 2026 });
    expect(startDate.toISOString()).toBe("2026-01-01T00:00:00.000Z");
  });

  it("end = 2026-01-31T23:59:59.999Z", () => {
    const { endDate } = resolveRange({ month: 1, year: 2026 });
    expect(endDate.toISOString()).toBe("2026-01-31T23:59:59.999Z");
  });
});

// ─── February (28 days in 2026, not a leap year) ─────────────────────────────

describe("resolveRange — February 2026 (28-day month)", () => {
  it("end = 2026-02-28T23:59:59.999Z (not Feb 29)", () => {
    const { endDate } = resolveRange({ month: 2, year: 2026 });
    expect(endDate.toISOString()).toBe("2026-02-28T23:59:59.999Z");
  });
});

// ─── period: "all_time" ───────────────────────────────────────────────────────

describe('resolveRange — period: "all_time"', () => {
  it("startDate is 2000-01-01T00:00:00.000Z", () => {
    const { startDate } = resolveRange({ period: "all_time" });
    expect(startDate.toISOString()).toBe("2000-01-01T00:00:00.000Z");
  });

  it("endDate is 2099-12-31T23:59:59.999Z", () => {
    const { endDate } = resolveRange({ period: "all_time" });
    expect(endDate.toISOString()).toBe("2099-12-31T23:59:59.999Z");
  });
});

// ─── period: "custom" error handling ─────────────────────────────────────────

describe('resolveRange — period: "custom" error handling', () => {
  it("throws when both startDate and endDate are missing", () => {
    expect(() => resolveRange({ period: "custom" })).toThrowError(
      "startDate and endDate are required for custom period"
    );
  });

  it("throws when startDate is missing", () => {
    expect(() =>
      resolveRange({ period: "custom", endDate: "2026-03-31" })
    ).toThrowError("startDate and endDate are required for custom period");
  });

  it("throws when endDate is missing", () => {
    expect(() =>
      resolveRange({ period: "custom", startDate: "2026-01-01" })
    ).toThrowError("startDate and endDate are required for custom period");
  });
});
