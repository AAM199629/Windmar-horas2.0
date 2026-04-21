/**
 * Commission summary aggregation — pure math tests
 *
 * Mirrors the logic the Commissions API uses to aggregate a list of
 * commission rows into a summary object. No Supabase calls — pure logic.
 */

import { describe, it, expect } from "vitest";

// ─── Helper (mirrors API summary logic) ──────────────────────────────────────

interface CommissionRow {
  amount: number;
  paidAmount: number;
  chargebackAmount: number;
  status: "estimated" | "partial" | "paid" | "chargeback";
  dealId: string;
}

function computeSummary(commissions: CommissionRow[]) {
  const earnedStatuses = new Set(["estimated", "partial", "paid"]);

  const totalEarned = commissions
    .filter((c) => earnedStatuses.has(c.status))
    .reduce((sum, c) => sum + c.amount, 0);

  const totalPaid = commissions.reduce((sum, c) => sum + c.paidAmount, 0);

  const totalEstimated = commissions
    .filter((c) => c.status === "estimated")
    .reduce((sum, c) => sum + c.amount, 0);

  const totalChargebacks = commissions.reduce(
    (sum, c) => sum + c.chargebackAmount,
    0
  );

  const netCommission = totalPaid - totalChargebacks;

  const dealCount = new Set(commissions.map((c) => c.dealId)).size;

  return {
    totalEarned,
    totalPaid,
    totalEstimated,
    totalChargebacks,
    netCommission,
    dealCount,
  };
}

// ─── Empty array ──────────────────────────────────────────────────────────────

describe("computeSummary — empty array", () => {
  it("returns all zeros when no commissions are provided", () => {
    const result = computeSummary([]);
    expect(result.totalEarned).toBe(0);
    expect(result.totalPaid).toBe(0);
    expect(result.totalEstimated).toBe(0);
    expect(result.totalChargebacks).toBe(0);
    expect(result.netCommission).toBe(0);
    expect(result.dealCount).toBe(0);
  });
});

// ─── Single paid commission ───────────────────────────────────────────────────

describe("computeSummary — one paid commission", () => {
  it("totalPaid equals amount and totalEstimated is 0", () => {
    const commissions: CommissionRow[] = [
      { amount: 4800, paidAmount: 4800, chargebackAmount: 0, status: "paid", dealId: "deal-1" },
    ];
    const result = computeSummary(commissions);
    expect(result.totalPaid).toBe(4800);
    expect(result.totalEstimated).toBe(0);
    expect(result.totalEarned).toBe(4800); // 'paid' is in earned set
    expect(result.totalChargebacks).toBe(0);
  });
});

// ─── Mixed estimated + paid ───────────────────────────────────────────────────

describe("computeSummary — mix of estimated and paid", () => {
  it("correctly splits totals between estimated and paid rows", () => {
    const commissions: CommissionRow[] = [
      { amount: 6600, paidAmount: 6600, chargebackAmount: 0, status: "paid",      dealId: "deal-2" },
      { amount: 7500, paidAmount: 0,    chargebackAmount: 0, status: "estimated", dealId: "deal-3" },
    ];
    const result = computeSummary(commissions);
    expect(result.totalEarned).toBe(14100);   // both statuses are in the earned set
    expect(result.totalPaid).toBe(6600);
    expect(result.totalEstimated).toBe(7500);
    expect(result.dealCount).toBe(2);
  });
});

// ─── Chargeback ───────────────────────────────────────────────────────────────

describe("computeSummary — chargeback status", () => {
  it("chargebackAmount is included in totalChargebacks regardless of amount", () => {
    const commissions: CommissionRow[] = [
      { amount: 5000, paidAmount: 0, chargebackAmount: 2500, status: "chargeback", dealId: "deal-4" },
    ];
    const result = computeSummary(commissions);
    expect(result.totalChargebacks).toBe(2500);
    // 'chargeback' is not in the earned set
    expect(result.totalEarned).toBe(0);
  });

  it("chargeback status row does not count toward totalEstimated", () => {
    const commissions: CommissionRow[] = [
      { amount: 5000, paidAmount: 0, chargebackAmount: 5000, status: "chargeback", dealId: "deal-5" },
    ];
    const result = computeSummary(commissions);
    expect(result.totalEstimated).toBe(0);
  });
});

// ─── netCommission ────────────────────────────────────────────────────────────

describe("computeSummary — netCommission = totalPaid - totalChargebacks", () => {
  it("net is correct when there are both paid and chargeback amounts", () => {
    const commissions: CommissionRow[] = [
      { amount: 4800, paidAmount: 4800, chargebackAmount: 0,    status: "paid",       dealId: "deal-6" },
      { amount: 1000, paidAmount: 0,    chargebackAmount: 1000, status: "chargeback", dealId: "deal-7" },
    ];
    const result = computeSummary(commissions);
    expect(result.totalPaid).toBe(4800);
    expect(result.totalChargebacks).toBe(1000);
    expect(result.netCommission).toBe(3800); // 4800 - 1000
  });

  it("netCommission is negative when chargebacks exceed payments", () => {
    const commissions: CommissionRow[] = [
      { amount: 500,  paidAmount: 500,  chargebackAmount: 0,    status: "paid",       dealId: "deal-8" },
      { amount: 2000, paidAmount: 0,    chargebackAmount: 2000, status: "chargeback", dealId: "deal-9" },
    ];
    const result = computeSummary(commissions);
    expect(result.netCommission).toBe(-1500); // 500 - 2000
  });
});

// ─── dealCount deduplication ──────────────────────────────────────────────────

describe("computeSummary — dealCount counts distinct dealIds", () => {
  it("two commission rows on the same deal count as one deal", () => {
    const commissions: CommissionRow[] = [
      { amount: 3000, paidAmount: 1500, chargebackAmount: 0, status: "partial",   dealId: "deal-10" },
      { amount: 1500, paidAmount: 1500, chargebackAmount: 0, status: "paid",      dealId: "deal-10" },
    ];
    const result = computeSummary(commissions);
    expect(result.dealCount).toBe(1);
  });

  it("three commissions across three different deals count as three deals", () => {
    const commissions: CommissionRow[] = [
      { amount: 4800, paidAmount: 4800, chargebackAmount: 0, status: "paid",      dealId: "deal-A" },
      { amount: 6600, paidAmount: 6600, chargebackAmount: 0, status: "paid",      dealId: "deal-B" },
      { amount: 7500, paidAmount: 0,    chargebackAmount: 0, status: "estimated", dealId: "deal-C" },
    ];
    const result = computeSummary(commissions);
    expect(result.dealCount).toBe(3);
  });
});
