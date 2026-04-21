/**
 * P1 — Leaderboard ranking sort logic tests
 * Tests the sortRankings function behavior for all 5 metric types.
 */

import { describe, it, expect } from "vitest";
import type { LeaderboardRanking, LeaderboardMetric } from "@/types";

// ─── Inline sortRankings (mirrors src/app/api/leaderboard/route.ts) ───────────
// We duplicate here so tests are self-contained and don't import Next.js server code.

function sortRankings(
  rankings: LeaderboardRanking[],
  metric: LeaderboardMetric
): LeaderboardRanking[] {
  return [...rankings].sort((a, b) => {
    switch (metric) {
      case "kw":
        return b.kw - a.kw;
      case "revenue":
        return b.revenue - a.revenue;
      case "commission":
        return b.estimatedCommission - a.estimatedCommission;
      case "avg_dollar_per_watt":
        return b.dollarPerWatt - a.dollarPerWatt;
      case "deals":
      default:
        if (b.deals !== a.deals) return b.deals - a.deals;
        return b.revenue - a.revenue;
    }
  });
}

function assignRanks(sorted: LeaderboardRanking[]): LeaderboardRanking[] {
  return sorted.map((r, i) => ({ ...r, rank: i + 1 }));
}

// ─── Sample dataset — 5 reps ─────────────────────────────────────────────────

const BASE_REPS: LeaderboardRanking[] = [
  {
    rank: 0,
    userId: "rep-1",
    name: "Ana Reyes",
    avatarUrl: null,
    initials: "AR",
    teamId: "team-a",
    teamName: "Team Alpha",
    deals: 18,
    netDeals: 18,
    cancelledDeals: 2,
    kw: 180,
    revenue: 900000,
    estimatedCommission: 108000,
    dollarPerWatt: 5.0,
  },
  {
    rank: 0,
    userId: "rep-2",
    name: "Miguel Torres",
    avatarUrl: null,
    initials: "MT",
    teamId: "team-b",
    teamName: "Team Beta",
    deals: 22,
    netDeals: 22,
    cancelledDeals: 1,
    kw: 220,
    revenue: 1100000,
    estimatedCommission: 132000,
    dollarPerWatt: 5.0,
  },
  {
    rank: 0,
    userId: "rep-3",
    name: "Carmen Vega",
    avatarUrl: null,
    initials: "CV",
    teamId: "team-a",
    teamName: "Team Alpha",
    deals: 15,
    netDeals: 15,
    cancelledDeals: 0,
    kw: 270,
    revenue: 1350000,
    estimatedCommission: 162000,
    dollarPerWatt: 5.0,
  },
  {
    rank: 0,
    userId: "rep-4",
    name: "Luis Mendez",
    avatarUrl: null,
    initials: "LM",
    teamId: "team-b",
    teamName: "Team Beta",
    deals: 22, // ties rep-2 on deals
    netDeals: 22,
    cancelledDeals: 3,
    kw: 200,
    revenue: 900000, // lower revenue than rep-2
    estimatedCommission: 120000,
    dollarPerWatt: 4.5,
  },
  {
    rank: 0,
    userId: "rep-5",
    name: "Sofia Ortiz",
    avatarUrl: null,
    initials: "SO",
    teamId: null,
    teamName: null,
    deals: 0, // zero deals
    netDeals: 0,
    cancelledDeals: 0,
    kw: 0,
    revenue: 0,
    estimatedCommission: 0,
    dollarPerWatt: 0,
  },
];

// ─── Deals metric ─────────────────────────────────────────────────────────────

describe('sortRankings — metric: "deals"', () => {
  it("sorts by deals descending", () => {
    const sorted = sortRankings(BASE_REPS, "deals");
    expect(sorted[0].deals).toBeGreaterThanOrEqual(sorted[1].deals);
    expect(sorted[1].deals).toBeGreaterThanOrEqual(sorted[2].deals);
    expect(sorted[2].deals).toBeGreaterThanOrEqual(sorted[3].deals);
  });

  it("tiebreaker: higher revenue wins rank when deals are equal (rep-2 vs rep-4)", () => {
    const sorted = sortRankings(BASE_REPS, "deals");
    // rep-2 (Miguel) has $1.1M vs rep-4 (Luis) has $900K — both have 22 deals
    const miguelIdx = sorted.findIndex((r) => r.userId === "rep-2");
    const luisIdx = sorted.findIndex((r) => r.userId === "rep-4");
    expect(miguelIdx).toBeLessThan(luisIdx);
  });

  it("rep with 0 deals appears at the bottom", () => {
    const sorted = sortRankings(BASE_REPS, "deals");
    expect(sorted[sorted.length - 1].deals).toBe(0);
    expect(sorted[sorted.length - 1].userId).toBe("rep-5");
  });

  it("ranks are 1-indexed and sequential after assignRanks", () => {
    const sorted = assignRanks(sortRankings(BASE_REPS, "deals"));
    sorted.forEach((r, i) => {
      expect(r.rank).toBe(i + 1);
    });
  });

  it("no gaps in rank sequence", () => {
    const sorted = assignRanks(sortRankings(BASE_REPS, "deals"));
    const ranks = sorted.map((r) => r.rank);
    for (let i = 0; i < ranks.length; i++) {
      expect(ranks[i]).toBe(i + 1);
    }
  });
});

// ─── kW metric ───────────────────────────────────────────────────────────────

describe('sortRankings — metric: "kw"', () => {
  it("sorts by kW descending", () => {
    const sorted = sortRankings(BASE_REPS, "kw");
    expect(sorted[0].kw).toBeGreaterThanOrEqual(sorted[1].kw);
    expect(sorted[1].kw).toBeGreaterThanOrEqual(sorted[2].kw);
  });

  it("highest kW rep is ranked first", () => {
    const sorted = sortRankings(BASE_REPS, "kw");
    // Carmen Vega has 270 kW — highest
    expect(sorted[0].userId).toBe("rep-3");
  });

  it("rep with 0 kW is ranked last", () => {
    const sorted = sortRankings(BASE_REPS, "kw");
    expect(sorted[sorted.length - 1].kw).toBe(0);
  });
});

// ─── Revenue metric ───────────────────────────────────────────────────────────

describe('sortRankings — metric: "revenue"', () => {
  it("sorts by revenue descending", () => {
    const sorted = sortRankings(BASE_REPS, "revenue");
    expect(sorted[0].revenue).toBeGreaterThanOrEqual(sorted[1].revenue);
    expect(sorted[1].revenue).toBeGreaterThanOrEqual(sorted[2].revenue);
  });

  it("highest revenue rep is ranked first", () => {
    const sorted = sortRankings(BASE_REPS, "revenue");
    // Carmen Vega has $1.35M — highest
    expect(sorted[0].userId).toBe("rep-3");
  });
});

// ─── Commission metric ────────────────────────────────────────────────────────

describe('sortRankings — metric: "commission"', () => {
  it("sorts by estimatedCommission descending", () => {
    const sorted = sortRankings(BASE_REPS, "commission");
    expect(sorted[0].estimatedCommission).toBeGreaterThanOrEqual(sorted[1].estimatedCommission);
    expect(sorted[1].estimatedCommission).toBeGreaterThanOrEqual(sorted[2].estimatedCommission);
  });

  it("highest commission rep is ranked first", () => {
    const sorted = sortRankings(BASE_REPS, "commission");
    // Carmen Vega has $162,000 — highest
    expect(sorted[0].userId).toBe("rep-3");
  });
});

// ─── avg_dollar_per_watt metric ───────────────────────────────────────────────

describe('sortRankings — metric: "avg_dollar_per_watt"', () => {
  it("sorts by dollarPerWatt descending", () => {
    const repsWithVaryingDpw: LeaderboardRanking[] = [
      { ...BASE_REPS[0], dollarPerWatt: 4.2 },
      { ...BASE_REPS[1], dollarPerWatt: 5.1 },
      { ...BASE_REPS[2], dollarPerWatt: 3.8 },
    ];
    const sorted = sortRankings(repsWithVaryingDpw, "avg_dollar_per_watt");
    expect(sorted[0].dollarPerWatt).toBe(5.1);
    expect(sorted[1].dollarPerWatt).toBe(4.2);
    expect(sorted[2].dollarPerWatt).toBe(3.8);
  });
});

// ─── Rank assignment ──────────────────────────────────────────────────────────

describe("assignRanks — rank assignment after sort", () => {
  it("always starts at rank 1", () => {
    const sorted = assignRanks(sortRankings(BASE_REPS, "deals"));
    expect(sorted[0].rank).toBe(1);
  });

  it("last rank equals the number of reps (5)", () => {
    const sorted = assignRanks(sortRankings(BASE_REPS, "deals"));
    expect(sorted[sorted.length - 1].rank).toBe(5);
  });

  it("does not mutate original array", () => {
    const original = BASE_REPS.map((r) => ({ ...r }));
    sortRankings(BASE_REPS, "deals");
    BASE_REPS.forEach((r, i) => {
      expect(r.rank).toBe(original[i].rank);
    });
  });
});
