/**
 * P0 — Leaderboard math accuracy tests
 * Pure computation tests — no Supabase, no network.
 * Validates dollar-per-watt calculation, aggregation, and ranking logic.
 */

import { describe, it, expect } from "vitest";

// ─── Inline helpers (mirror the API route logic) ──────────────────────────────

function calcDollarPerWatt(revenue: number, kw: number): number {
  if (kw <= 0) return 0;
  return revenue / (kw * 1000);
}

interface Deal {
  kw: number;
  revenue: number;
  isCancelled: boolean;
}

interface AggregateResult {
  netDeals: number;
  cancelledDeals: number;
  totalKw: number;
  totalRevenue: number;
}

function aggregateRankings(deals: Deal[]): AggregateResult {
  const net = deals.filter((d) => !d.isCancelled);
  return {
    netDeals: net.length,
    cancelledDeals: deals.length - net.length,
    totalKw: net.reduce((s, d) => s + d.kw, 0),
    totalRevenue: net.reduce((s, d) => s + d.revenue, 0),
  };
}

interface RepStats {
  name: string;
  deals: number;
  kw: number;
  revenue: number;
  commission: number;
}

function sortByDeals(reps: RepStats[]): RepStats[] {
  return [...reps].sort((a, b) => {
    if (b.deals !== a.deals) return b.deals - a.deals;
    return b.revenue - a.revenue; // tiebreaker
  });
}

function sortByKw(reps: RepStats[]): RepStats[] {
  return [...reps].sort((a, b) => b.kw - a.kw);
}

function sortByRevenue(reps: RepStats[]): RepStats[] {
  return [...reps].sort((a, b) => b.revenue - a.revenue);
}

function sortByCommission(reps: RepStats[]): RepStats[] {
  return [...reps].sort((a, b) => b.commission - a.commission);
}

// ─── calcDollarPerWatt ────────────────────────────────────────────────────────

describe("calcDollarPerWatt", () => {
  it("computes revenue / (kw * 1000) correctly", () => {
    // $50,000 revenue, 10 kW → $50,000 / 10,000W = $5.00/W
    expect(calcDollarPerWatt(50000, 10)).toBeCloseTo(5.0, 5);
  });

  it("returns 0 when kW is 0 (no division by zero)", () => {
    expect(calcDollarPerWatt(99999, 0)).toBe(0);
  });

  it("returns 0 when both revenue and kW are 0", () => {
    expect(calcDollarPerWatt(0, 0)).toBe(0);
  });

  it("handles fractional kW correctly", () => {
    // $4,500 revenue, 7.5 kW → $4,500 / 7,500W = $0.60/W
    expect(calcDollarPerWatt(4500, 7.5)).toBeCloseTo(0.6, 5);
  });

  it("handles large values without overflow", () => {
    expect(calcDollarPerWatt(1_000_000, 100)).toBeCloseTo(10, 2);
  });
});

// ─── aggregateRankings ────────────────────────────────────────────────────────

describe("aggregateRankings", () => {
  it("cancelled deals are excluded from net count and totals", () => {
    const deals: Deal[] = [
      { kw: 10, revenue: 50000, isCancelled: false },
      { kw: 8, revenue: 40000, isCancelled: true }, // cancelled — must be excluded
      { kw: 12, revenue: 60000, isCancelled: false },
    ];
    const result = aggregateRankings(deals);
    expect(result.netDeals).toBe(2);
    expect(result.cancelledDeals).toBe(1);
    expect(result.totalKw).toBe(22); // 10 + 12 only
    expect(result.totalRevenue).toBe(110000); // 50000 + 60000 only
  });

  it("3 active deals + 1 cancelled → netDeals=3, cancelledDeals=1", () => {
    const deals: Deal[] = [
      { kw: 8, revenue: 40000, isCancelled: false },
      { kw: 10, revenue: 50000, isCancelled: false },
      { kw: 12, revenue: 60000, isCancelled: false },
      { kw: 15, revenue: 70000, isCancelled: true },
    ];
    const result = aggregateRankings(deals);
    expect(result.netDeals).toBe(3);
    expect(result.cancelledDeals).toBe(1);
  });

  it("all deals cancelled → all totals are 0", () => {
    const deals: Deal[] = [
      { kw: 8, revenue: 40000, isCancelled: true },
      { kw: 12, revenue: 60000, isCancelled: true },
    ];
    const result = aggregateRankings(deals);
    expect(result.netDeals).toBe(0);
    expect(result.cancelledDeals).toBe(2);
    expect(result.totalKw).toBe(0);
    expect(result.totalRevenue).toBe(0);
  });

  it("empty deals array → all zeroes", () => {
    const result = aggregateRankings([]);
    expect(result.netDeals).toBe(0);
    expect(result.cancelledDeals).toBe(0);
    expect(result.totalKw).toBe(0);
    expect(result.totalRevenue).toBe(0);
  });

  it("team aggregate equals sum of individual members' net stats", () => {
    // Simulate two team members
    const memberADeals: Deal[] = [
      { kw: 10, revenue: 50000, isCancelled: false },
      { kw: 8, revenue: 40000, isCancelled: false },
    ];
    const memberBDeals: Deal[] = [
      { kw: 12, revenue: 60000, isCancelled: false },
      { kw: 5, revenue: 25000, isCancelled: true },
    ];

    const memberA = aggregateRankings(memberADeals);
    const memberB = aggregateRankings(memberBDeals);

    const teamKw = memberA.totalKw + memberB.totalKw;
    const teamRevenue = memberA.totalRevenue + memberB.totalRevenue;

    // Independently aggregate all deals and compare
    const allDeals = [...memberADeals, ...memberBDeals];
    const teamResult = aggregateRankings(allDeals);

    expect(teamResult.totalKw).toBe(teamKw);
    expect(teamResult.totalRevenue).toBe(teamRevenue);
  });
});

// ─── Rankings sort logic ──────────────────────────────────────────────────────

describe("Rankings sort — deals metric (primary: deals DESC, tiebreaker: revenue DESC)", () => {
  const reps: RepStats[] = [
    { name: "Alice", deals: 10, kw: 100, revenue: 500000, commission: 60000 },
    { name: "Bob", deals: 15, kw: 80, revenue: 400000, commission: 48000 },
    { name: "Carlos", deals: 15, kw: 90, revenue: 450000, commission: 54000 }, // ties Bob on deals
    { name: "Diana", deals: 5, kw: 60, revenue: 300000, commission: 36000 },
  ];

  it("sorts by deals descending", () => {
    const sorted = sortByDeals(reps);
    expect(sorted[0].deals).toBeGreaterThanOrEqual(sorted[1].deals);
    expect(sorted[1].deals).toBeGreaterThanOrEqual(sorted[2].deals);
  });

  it("tiebreaker: higher revenue wins when deals are equal", () => {
    const sorted = sortByDeals(reps);
    // Bob and Carlos both have 15 deals; Carlos has higher revenue ($450k vs $400k)
    expect(sorted[0].name).toBe("Carlos");
    expect(sorted[1].name).toBe("Bob");
  });

  it("rep with fewest deals appears at bottom", () => {
    const sorted = sortByDeals(reps);
    expect(sorted[sorted.length - 1].name).toBe("Diana");
  });
});

describe("Rankings sort — kW metric", () => {
  const reps: RepStats[] = [
    { name: "Alice", deals: 10, kw: 100, revenue: 500000, commission: 60000 },
    { name: "Bob", deals: 15, kw: 80, revenue: 400000, commission: 48000 },
    { name: "Carlos", deals: 8, kw: 120, revenue: 600000, commission: 72000 },
  ];

  it("sorts by kW descending", () => {
    const sorted = sortByKw(reps);
    expect(sorted[0].kw).toBe(120);
    expect(sorted[1].kw).toBe(100);
    expect(sorted[2].kw).toBe(80);
  });
});

describe("Rankings sort — revenue metric", () => {
  const reps: RepStats[] = [
    { name: "Alice", deals: 10, kw: 100, revenue: 500000, commission: 60000 },
    { name: "Bob", deals: 15, kw: 80, revenue: 400000, commission: 48000 },
    { name: "Carlos", deals: 8, kw: 120, revenue: 600000, commission: 72000 },
  ];

  it("sorts by revenue descending", () => {
    const sorted = sortByRevenue(reps);
    expect(sorted[0].revenue).toBe(600000);
    expect(sorted[1].revenue).toBe(500000);
    expect(sorted[2].revenue).toBe(400000);
  });
});

describe("Rankings sort — commission metric", () => {
  const reps: RepStats[] = [
    { name: "Alice", deals: 10, kw: 100, revenue: 500000, commission: 60000 },
    { name: "Bob", deals: 15, kw: 80, revenue: 400000, commission: 48000 },
    { name: "Carlos", deals: 8, kw: 120, revenue: 600000, commission: 72000 },
  ];

  it("sorts by commission descending", () => {
    const sorted = sortByCommission(reps);
    expect(sorted[0].commission).toBe(72000);
    expect(sorted[1].commission).toBe(60000);
    expect(sorted[2].commission).toBe(48000);
  });
});
