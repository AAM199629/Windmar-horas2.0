/**
 * Deal display formatting helpers — unit tests
 *
 * Tests the pure formatting utilities from src/lib/utils.ts that are used
 * to render deal data in the Deals table and detail views.
 *
 * All helpers are imported directly — no Supabase mocking needed.
 */

import { describe, it, expect } from "vitest";
import { formatCurrency, formatKw, formatDate } from "@/lib/utils";

// ─── formatCurrency ───────────────────────────────────────────────────────────

describe("formatCurrency — normal values", () => {
  it("formats 1234.5 as '$1,234.50' (always two decimal places)", () => {
    expect(formatCurrency(1234.5)).toBe("$1,234.50");
  });

  it("formats a large value with thousands separator and two decimals", () => {
    expect(formatCurrency(25000)).toBe("$25,000.00");
  });

  it("formats a value with two decimal places correctly", () => {
    expect(formatCurrency(9.99)).toBe("$9.99");
  });
});

describe("formatCurrency — zero and negative", () => {
  it("formats 0 as '$0.00' (always two decimal places)", () => {
    expect(formatCurrency(0)).toBe("$0.00");
  });

  it("formats negative values with a minus sign and two decimals", () => {
    expect(formatCurrency(-500)).toBe("-$500.00");
  });
});

describe("formatCurrency — null / undefined → dash sentinel", () => {
  it("returns '$—' for null", () => {
    expect(formatCurrency(null)).toBe("$—");
  });

  it("returns '$—' for undefined", () => {
    expect(formatCurrency(undefined)).toBe("$—");
  });
});

describe("formatCurrency — compact mode", () => {
  it("1_500_000 → '$1.5M' in compact mode", () => {
    expect(formatCurrency(1_500_000, { compact: true })).toBe("$1.5M");
  });

  it("25_000 → '$25K' in compact mode", () => {
    expect(formatCurrency(25_000, { compact: true })).toBe("$25K");
  });

  it("999 → full dollar format (below 1K threshold) in compact mode", () => {
    // Below 1 000 — falls through to normal Intl formatting
    expect(formatCurrency(999, { compact: true })).toBe("$999.00");
  });
});

// ─── formatKw ─────────────────────────────────────────────────────────────────

describe("formatKw — normal values", () => {
  it("formats 8.5 as '8.50 kW'", () => {
    expect(formatKw(8.5)).toBe("8.50 kW");
  });

  it("formats 10 as '10.00 kW' (always two decimal places)", () => {
    expect(formatKw(10)).toBe("10.00 kW");
  });

  it("formats 0 as '0.00 kW'", () => {
    expect(formatKw(0)).toBe("0.00 kW");
  });

  it("formats a large system correctly", () => {
    expect(formatKw(24.6)).toBe("24.60 kW");
  });
});

describe("formatKw — null / undefined → em dash", () => {
  it("returns '—' for null", () => {
    expect(formatKw(null)).toBe("—");
  });

  it("returns '—' for undefined", () => {
    expect(formatKw(undefined)).toBe("—");
  });
});

// ─── formatDate ───────────────────────────────────────────────────────────────

describe("formatDate — ISO string input", () => {
  it("formats '2026-04-15T12:00:00Z' as a readable date (contains Apr and 2026)", () => {
    // noon UTC — safe from day-boundary shifts in any UTC-offset runtime
    const result = formatDate("2026-04-15T12:00:00Z");
    // Output is locale-dependent but always includes month abbreviation and year
    expect(result).toContain("2026");
    expect(result).toMatch(/Apr/i);
  });

  it("formats '2026-01-15T12:00:00Z' — year and month are present (noon UTC avoids day-boundary shift)", () => {
    // formatDate uses toLocaleDateString (local timezone), so midnight UTC dates
    // can shift to the prior day in UTC-offset runtimes. Use noon UTC to be safe.
    const result = formatDate("2026-01-15T12:00:00Z");
    expect(result).toContain("2026");
    expect(result).toMatch(/Jan/i);
  });

  it("result is a non-empty string for a valid date", () => {
    const result = formatDate("2025-12-25T12:00:00Z");
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
    expect(result).not.toBe("—");
  });
});

describe("formatDate — null / undefined / falsy → em dash", () => {
  it("returns '—' for null", () => {
    expect(formatDate(null)).toBe("—");
  });

  it("returns '—' for undefined", () => {
    expect(formatDate(undefined)).toBe("—");
  });

  it("returns '—' for empty string", () => {
    expect(formatDate("")).toBe("—");
  });
});

describe("formatDate — Date object input", () => {
  it("accepts a Date object and formats it (noon UTC avoids day-boundary shifts)", () => {
    const d = new Date("2026-06-15T12:00:00.000Z");
    const result = formatDate(d);
    expect(result).toContain("2026");
    expect(result).toMatch(/Jun/i);
  });
});

describe("formatDate — short mode", () => {
  it("short mode omits the year", () => {
    const full  = formatDate("2026-04-15T12:00:00Z");
    const short = formatDate("2026-04-15T12:00:00Z", { short: true });
    // Short format: "Apr 15" — no year
    expect(short).not.toContain("2026");
    expect(short.length).toBeLessThan(full.length);
  });
});
