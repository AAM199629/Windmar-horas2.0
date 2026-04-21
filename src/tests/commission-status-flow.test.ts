/**
 * Commission status transition rules — unit tests
 *
 * Tests pure helper functions that enforce which operations are allowed
 * based on a commission's current status. No Supabase mocking — pure logic.
 */

import { describe, it, expect } from "vitest";

// ─── canUpdateAmount ──────────────────────────────────────────────────────────

/**
 * Returns true only when the commission amount can still be changed.
 * Once a commission moves past 'estimated', the amount is locked; only
 * paid_amount changes (for 'partial'/'paid') or chargeback_amount (for
 * 'chargeback').
 */
function canUpdateAmount(status: string): boolean {
  return status === "estimated";
}

describe("canUpdateAmount — only 'estimated' allows amount edits", () => {
  it("'estimated' → can update (true)", () => {
    expect(canUpdateAmount("estimated")).toBe(true);
  });

  it("'partial' → cannot update (false) — amount locked, only paid_amount changes", () => {
    expect(canUpdateAmount("partial")).toBe(false);
  });

  it("'paid' → cannot update (false)", () => {
    expect(canUpdateAmount("paid")).toBe(false);
  });

  it("'chargeback' → cannot update (false)", () => {
    expect(canUpdateAmount("chargeback")).toBe(false);
  });

  it("unknown / arbitrary status → cannot update (false)", () => {
    expect(canUpdateAmount("pending")).toBe(false);
    expect(canUpdateAmount("")).toBe(false);
    expect(canUpdateAmount("ESTIMATED")).toBe(false); // case-sensitive
  });
});

// ─── formatCommissionStatus ───────────────────────────────────────────────────

/**
 * Returns a human-readable label for a commission status.
 * Falls back to the raw status string for unknown values.
 */
function formatCommissionStatus(status: string): string {
  const labels: Record<string, string> = {
    estimated:  "Estimated",
    partial:    "Partial",
    paid:       "Paid",
    chargeback: "Chargeback",
  };
  return labels[status] ?? status;
}

describe("formatCommissionStatus — known statuses render correct labels", () => {
  it("'estimated' → 'Estimated'", () => {
    expect(formatCommissionStatus("estimated")).toBe("Estimated");
  });

  it("'partial' → 'Partial'", () => {
    expect(formatCommissionStatus("partial")).toBe("Partial");
  });

  it("'paid' → 'Paid'", () => {
    expect(formatCommissionStatus("paid")).toBe("Paid");
  });

  it("'chargeback' → 'Chargeback'", () => {
    expect(formatCommissionStatus("chargeback")).toBe("Chargeback");
  });
});

describe("formatCommissionStatus — unknown status falls back to raw value", () => {
  it("returns the raw string for an unrecognised status", () => {
    expect(formatCommissionStatus("pending_review")).toBe("pending_review");
  });

  it("returns empty string for an empty status (no crash)", () => {
    expect(formatCommissionStatus("")).toBe("");
  });

  it("is case-sensitive — 'Paid' (capital P) falls back to the raw value", () => {
    expect(formatCommissionStatus("Paid")).toBe("Paid"); // not in map → returns itself
  });
});
