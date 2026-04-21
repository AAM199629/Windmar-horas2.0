/**
 * Leads stats — conversion rate and status breakdown
 *
 * Tests the computeLeadsStats helper inline. Logic mirrors what the
 * leads API / summary card will use server-side.
 *
 * Key invariants:
 *  - dq_lost and credit_fail are excluded from the conversion denominator
 *    because they were never real sales opportunities.
 *  - total counts every lead regardless of status.
 *  - conversionRate is always in [0, 1].
 */

import { describe, it, expect } from "vitest";

// ─── Types & helper (mirrors /api/leads logic) ────────────────────────────────

type LeadStatus =
  | "new"
  | "appointment_set"
  | "sat_down"
  | "proposal"
  | "credit_fail"
  | "sold"
  | "dq_lost";

function computeLeadsStats(leads: Array<{ status: LeadStatus }>) {
  const byStatus: Record<LeadStatus, number> = {
    new: 0,
    appointment_set: 0,
    sat_down: 0,
    proposal: 0,
    credit_fail: 0,
    sold: 0,
    dq_lost: 0,
  };
  for (const lead of leads) {
    byStatus[lead.status]++;
  }
  const total = leads.length;
  const excludedFromRate = byStatus.dq_lost + byStatus.credit_fail;
  const denominator = total - excludedFromRate;
  const conversionRate = denominator > 0 ? byStatus.sold / denominator : 0;
  return { byStatus, total, conversionRate };
}

// ─── Empty input ──────────────────────────────────────────────────────────────

describe("computeLeadsStats — empty array", () => {
  it("total is 0", () => {
    const result = computeLeadsStats([]);
    expect(result.total).toBe(0);
  });

  it("conversionRate is 0 (no division by zero)", () => {
    const result = computeLeadsStats([]);
    expect(result.conversionRate).toBe(0);
  });

  it("every status bucket is 0", () => {
    const result = computeLeadsStats([]);
    expect(result.byStatus.new).toBe(0);
    expect(result.byStatus.appointment_set).toBe(0);
    expect(result.byStatus.sat_down).toBe(0);
    expect(result.byStatus.proposal).toBe(0);
    expect(result.byStatus.credit_fail).toBe(0);
    expect(result.byStatus.sold).toBe(0);
    expect(result.byStatus.dq_lost).toBe(0);
  });
});

// ─── All sold ─────────────────────────────────────────────────────────────────

describe("computeLeadsStats — all leads sold", () => {
  const leads = Array.from({ length: 5 }, () => ({ status: "sold" as LeadStatus }));

  it("conversionRate is exactly 1.0", () => {
    const result = computeLeadsStats(leads);
    expect(result.conversionRate).toBe(1.0);
  });

  it("total equals number of leads", () => {
    const result = computeLeadsStats(leads);
    expect(result.total).toBe(5);
  });

  it("byStatus.sold equals total", () => {
    const result = computeLeadsStats(leads);
    expect(result.byStatus.sold).toBe(5);
  });
});

// ─── No sold ──────────────────────────────────────────────────────────────────

describe("computeLeadsStats — no sold leads", () => {
  it("conversionRate is 0 when nobody is sold", () => {
    const leads: Array<{ status: LeadStatus }> = [
      { status: "new" },
      { status: "appointment_set" },
      { status: "proposal" },
    ];
    const result = computeLeadsStats(leads);
    expect(result.conversionRate).toBe(0);
  });
});

// ─── Mixed input ──────────────────────────────────────────────────────────────

describe("computeLeadsStats — mixed statuses (10 new, 5 proposal, 2 sold, 3 dq_lost)", () => {
  const leads: Array<{ status: LeadStatus }> = [
    ...Array.from({ length: 10 }, () => ({ status: "new" as LeadStatus })),
    ...Array.from({ length: 5 },  () => ({ status: "proposal" as LeadStatus })),
    ...Array.from({ length: 2 },  () => ({ status: "sold" as LeadStatus })),
    ...Array.from({ length: 3 },  () => ({ status: "dq_lost" as LeadStatus })),
  ];

  it("total is 20 (all leads counted)", () => {
    const result = computeLeadsStats(leads);
    expect(result.total).toBe(20);
  });

  it("byStatus counts are correct", () => {
    const result = computeLeadsStats(leads);
    expect(result.byStatus.new).toBe(10);
    expect(result.byStatus.proposal).toBe(5);
    expect(result.byStatus.sold).toBe(2);
    expect(result.byStatus.dq_lost).toBe(3);
  });

  it("conversionRate is 2/(20-3) ≈ 0.1176", () => {
    const result = computeLeadsStats(leads);
    expect(result.conversionRate).toBeCloseTo(2 / 17, 6);
  });

  it("conversionRate is less than 1", () => {
    const result = computeLeadsStats(leads);
    expect(result.conversionRate).toBeLessThan(1);
  });

  it("conversionRate is greater than 0", () => {
    const result = computeLeadsStats(leads);
    expect(result.conversionRate).toBeGreaterThan(0);
  });
});

// ─── dq_lost and credit_fail excluded from denominator ───────────────────────

describe("computeLeadsStats — excluded statuses do not inflate denominator", () => {
  it("dq_lost leads are excluded from the conversion denominator", () => {
    // 1 sold, 9 dq_lost → denominator = 10 - 9 = 1 → rate = 1.0
    const leads: Array<{ status: LeadStatus }> = [
      { status: "sold" },
      ...Array.from({ length: 9 }, () => ({ status: "dq_lost" as LeadStatus })),
    ];
    const result = computeLeadsStats(leads);
    expect(result.total).toBe(10);
    expect(result.conversionRate).toBe(1.0);
  });

  it("credit_fail leads are excluded from the conversion denominator", () => {
    // 1 sold, 4 credit_fail → denominator = 5 - 4 = 1 → rate = 1.0
    const leads: Array<{ status: LeadStatus }> = [
      { status: "sold" },
      ...Array.from({ length: 4 }, () => ({ status: "credit_fail" as LeadStatus })),
    ];
    const result = computeLeadsStats(leads);
    expect(result.total).toBe(5);
    expect(result.conversionRate).toBe(1.0);
  });

  it("both dq_lost and credit_fail together are excluded", () => {
    // 2 sold, 3 dq_lost, 5 credit_fail, 2 new → total=12, excluded=8, denom=4, rate=2/4=0.5
    const leads: Array<{ status: LeadStatus }> = [
      { status: "sold" },
      { status: "sold" },
      ...Array.from({ length: 3 }, () => ({ status: "dq_lost" as LeadStatus })),
      ...Array.from({ length: 5 }, () => ({ status: "credit_fail" as LeadStatus })),
      { status: "new" },
      { status: "new" },
    ];
    const result = computeLeadsStats(leads);
    expect(result.total).toBe(12);
    expect(result.conversionRate).toBe(0.5);
  });

  it("total counts ALL leads including excluded ones", () => {
    const leads: Array<{ status: LeadStatus }> = [
      { status: "dq_lost" },
      { status: "credit_fail" },
      { status: "new" },
    ];
    const result = computeLeadsStats(leads);
    expect(result.total).toBe(3);
  });
});

// ─── conversionRate bounds ────────────────────────────────────────────────────

describe("computeLeadsStats — conversionRate is always in [0, 1]", () => {
  it("rate is 0 when there are only new leads", () => {
    const leads = Array.from({ length: 10 }, () => ({ status: "new" as LeadStatus }));
    const { conversionRate } = computeLeadsStats(leads);
    expect(conversionRate).toBeGreaterThanOrEqual(0);
    expect(conversionRate).toBeLessThanOrEqual(1);
  });

  it("rate is 1 when all eligible leads are sold", () => {
    const leads = Array.from({ length: 7 }, () => ({ status: "sold" as LeadStatus }));
    const { conversionRate } = computeLeadsStats(leads);
    expect(conversionRate).toBeGreaterThanOrEqual(0);
    expect(conversionRate).toBeLessThanOrEqual(1);
  });

  it("rate is 0 when only excluded statuses exist (no real denominator)", () => {
    const leads: Array<{ status: LeadStatus }> = [
      { status: "dq_lost" },
      { status: "credit_fail" },
    ];
    const { conversionRate } = computeLeadsStats(leads);
    expect(conversionRate).toBe(0);
  });
});
