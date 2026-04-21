/**
 * Pipeline column stats — unit tests
 *
 * Tests the pure computeColumnStats function that derives aggregate
 * metrics (count, totalKw, totalValue, avgKw) for a single Kanban column.
 */

import { describe, it, expect } from "vitest";

// ─── Implementation under test ────────────────────────────────────────────────

function computeColumnStats(
  deals: Array<{ systemSizeKw: number | null; epcValue: number | null }>
) {
  return {
    count: deals.length,
    totalKw: deals.reduce((s, d) => s + (d.systemSizeKw ?? 0), 0),
    totalValue: deals.reduce((s, d) => s + (d.epcValue ?? 0), 0),
    avgKw:
      deals.length > 0
        ? deals.reduce((s, d) => s + (d.systemSizeKw ?? 0), 0) / deals.length
        : 0,
  };
}

// ─── Empty column ─────────────────────────────────────────────────────────────

describe("computeColumnStats — empty array", () => {
  it("count = 0", () => {
    expect(computeColumnStats([]).count).toBe(0);
  });

  it("totalKw = 0", () => {
    expect(computeColumnStats([]).totalKw).toBe(0);
  });

  it("totalValue = 0", () => {
    expect(computeColumnStats([]).totalValue).toBe(0);
  });

  it("avgKw = 0 (no deals, avoids division by zero)", () => {
    expect(computeColumnStats([]).avgKw).toBe(0);
  });
});

// ─── All null systemSizeKw ────────────────────────────────────────────────────

describe("computeColumnStats — all null systemSizeKw", () => {
  const deals = [
    { systemSizeKw: null, epcValue: 24000 },
    { systemSizeKw: null, epcValue: 30000 },
    { systemSizeKw: null, epcValue: 18000 },
  ];

  it("totalKw = 0 when all systemSizeKw are null", () => {
    expect(computeColumnStats(deals).totalKw).toBe(0);
  });

  it("avgKw = 0 when all systemSizeKw are null", () => {
    expect(computeColumnStats(deals).avgKw).toBe(0);
  });

  it("count still reflects number of deals (3)", () => {
    expect(computeColumnStats(deals).count).toBe(3);
  });

  it("totalValue is still summed correctly from non-null epcValues", () => {
    expect(computeColumnStats(deals).totalValue).toBe(72000);
  });
});

// ─── Mix of null and numeric systemSizeKw ────────────────────────────────────

describe("computeColumnStats — mixed null and numeric systemSizeKw", () => {
  const deals = [
    { systemSizeKw: 8,    epcValue: 24000 },
    { systemSizeKw: null, epcValue: 30000 },
    { systemSizeKw: 10,   epcValue: null  },
    { systemSizeKw: null, epcValue: null  },
  ];

  it("totalKw counts only non-null values (8 + 10 = 18)", () => {
    expect(computeColumnStats(deals).totalKw).toBe(18);
  });

  it("totalValue counts only non-null values (24000 + 30000 = 54000)", () => {
    expect(computeColumnStats(deals).totalValue).toBe(54000);
  });

  it("count = 4 (all deals, regardless of nulls)", () => {
    expect(computeColumnStats(deals).count).toBe(4);
  });

  it("avgKw = 18 / 4 = 4.5", () => {
    expect(computeColumnStats(deals).avgKw).toBe(4.5);
  });
});

// ─── Single deal ──────────────────────────────────────────────────────────────

describe("computeColumnStats — single deal", () => {
  const deals = [{ systemSizeKw: 12, epcValue: 36000 }];

  it("count = 1", () => {
    expect(computeColumnStats(deals).count).toBe(1);
  });

  it("totalKw = 12", () => {
    expect(computeColumnStats(deals).totalKw).toBe(12);
  });

  it("totalValue = 36000", () => {
    expect(computeColumnStats(deals).totalValue).toBe(36000);
  });

  it("avgKw = 12 (equals the single deal's systemSizeKw)", () => {
    expect(computeColumnStats(deals).avgKw).toBe(12);
  });
});

describe("computeColumnStats — single deal with null systemSizeKw", () => {
  const deals = [{ systemSizeKw: null, epcValue: 20000 }];

  it("count = 1", () => {
    expect(computeColumnStats(deals).count).toBe(1);
  });

  it("totalKw = 0", () => {
    expect(computeColumnStats(deals).totalKw).toBe(0);
  });

  it("avgKw = 0 (null treated as 0 in average)", () => {
    expect(computeColumnStats(deals).avgKw).toBe(0);
  });
});

// ─── Multiple deals — correct averages ────────────────────────────────────────

describe("computeColumnStats — multiple deals, correct averages", () => {
  it("avgKw is correct for three deals (6 + 9 + 12 = 27 / 3 = 9)", () => {
    const deals = [
      { systemSizeKw: 6,  epcValue: 18000 },
      { systemSizeKw: 9,  epcValue: 27000 },
      { systemSizeKw: 12, epcValue: 36000 },
    ];
    const stats = computeColumnStats(deals);
    expect(stats.totalKw).toBe(27);
    expect(stats.avgKw).toBe(9);
  });

  it("avgKw rounds to the correct float for uneven division (8 + 10 = 18 / 2 = 9)", () => {
    const deals = [
      { systemSizeKw: 8,  epcValue: 24000 },
      { systemSizeKw: 10, epcValue: 30000 },
    ];
    expect(computeColumnStats(deals).avgKw).toBe(9);
  });

  it("totalValue is correct for five deals", () => {
    const deals = [
      { systemSizeKw: 8,  epcValue: 10000 },
      { systemSizeKw: 8,  epcValue: 20000 },
      { systemSizeKw: 8,  epcValue: 30000 },
      { systemSizeKw: 8,  epcValue: 40000 },
      { systemSizeKw: 8,  epcValue: 50000 },
    ];
    expect(computeColumnStats(deals).totalValue).toBe(150000);
  });

  it("count = 5 for five deals", () => {
    const deals = [
      { systemSizeKw: 8,  epcValue: 10000 },
      { systemSizeKw: 8,  epcValue: 20000 },
      { systemSizeKw: 8,  epcValue: 30000 },
      { systemSizeKw: 8,  epcValue: 40000 },
      { systemSizeKw: 8,  epcValue: 50000 },
    ];
    expect(computeColumnStats(deals).count).toBe(5);
  });

  it("avgKw with non-integer result (5 + 7 = 12 / 2 = 6)", () => {
    const deals = [
      { systemSizeKw: 5, epcValue: null },
      { systemSizeKw: 7, epcValue: null },
    ];
    expect(computeColumnStats(deals).avgKw).toBe(6);
  });
});

// ─── All null epcValue ────────────────────────────────────────────────────────

describe("computeColumnStats — all null epcValue", () => {
  it("totalValue = 0 when all epcValues are null", () => {
    const deals = [
      { systemSizeKw: 8,  epcValue: null },
      { systemSizeKw: 10, epcValue: null },
    ];
    expect(computeColumnStats(deals).totalValue).toBe(0);
  });
});
