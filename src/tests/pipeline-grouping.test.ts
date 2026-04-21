/**
 * Pipeline stage grouping — unit tests
 *
 * Tests the pure groupByStage function that buckets deals into ordered
 * Kanban columns. Mirrors the logic in the Pipeline API route.
 */

import { describe, it, expect } from "vitest";

// ─── Stage order (mirrors /api/sales/pipeline/route.ts) ──────────────────────

const STAGE_ORDER = [
  "signed",
  "pre_engineering",
  "engineering_complete",
  "ntp_submitted",
  "ntp_approved",
  "permit_submitted",
  "permit_approved",
  "installation_scheduled",
  "installed",
  "inspection_passed",
  "pto_submitted",
  "pto_approved",
] as const;

// ─── Types ────────────────────────────────────────────────────────────────────

interface MinDeal {
  id: string;
  stage: string;
  systemSizeKw: number | null;
  epcValue: number | null;
}

interface Column {
  stage: string;
  deals: MinDeal[];
  totalCount: number;
  totalKw: number;
  totalValue: number;
}

// ─── Implementation under test ────────────────────────────────────────────────

function groupByStage(deals: MinDeal[]): Column[] {
  return STAGE_ORDER.map((stage) => {
    const stageDeals = deals.filter((d) => d.stage === stage);
    return {
      stage,
      deals: stageDeals,
      totalCount: stageDeals.length,
      totalKw: stageDeals.reduce((sum, d) => sum + (d.systemSizeKw ?? 0), 0),
      totalValue: stageDeals.reduce((sum, d) => sum + (d.epcValue ?? 0), 0),
    };
  });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeDeal(
  id: string,
  stage: string,
  systemSizeKw: number | null = null,
  epcValue: number | null = null
): MinDeal {
  return { id, stage, systemSizeKw, epcValue };
}

// ─── Empty input ──────────────────────────────────────────────────────────────

describe("groupByStage — empty array", () => {
  it("returns exactly 12 columns", () => {
    const columns = groupByStage([]);
    expect(columns).toHaveLength(12);
  });

  it("all columns have totalCount = 0", () => {
    const columns = groupByStage([]);
    columns.forEach((col) => expect(col.totalCount).toBe(0));
  });

  it("all columns have totalKw = 0", () => {
    const columns = groupByStage([]);
    columns.forEach((col) => expect(col.totalKw).toBe(0));
  });

  it("all columns have totalValue = 0", () => {
    const columns = groupByStage([]);
    columns.forEach((col) => expect(col.totalValue).toBe(0));
  });

  it("all columns have an empty deals array", () => {
    const columns = groupByStage([]);
    columns.forEach((col) => expect(col.deals).toHaveLength(0));
  });
});

// ─── Single deal in first stage ───────────────────────────────────────────────

describe("groupByStage — one deal in 'signed'", () => {
  const deal = makeDeal("d1", "signed", 8, 24000);

  it("first column (signed) has totalCount = 1", () => {
    const columns = groupByStage([deal]);
    expect(columns[0].totalCount).toBe(1);
  });

  it("first column contains the deal object", () => {
    const columns = groupByStage([deal]);
    expect(columns[0].deals[0]).toEqual(deal);
  });

  it("all other 11 columns have totalCount = 0", () => {
    const columns = groupByStage([deal]);
    columns.slice(1).forEach((col) => expect(col.totalCount).toBe(0));
  });

  it("first column totalKw = 8", () => {
    const columns = groupByStage([deal]);
    expect(columns[0].totalKw).toBe(8);
  });

  it("first column totalValue = 24000", () => {
    const columns = groupByStage([deal]);
    expect(columns[0].totalValue).toBe(24000);
  });
});

// ─── Deals spread across multiple stages ─────────────────────────────────────

describe("groupByStage — deals spread across multiple stages", () => {
  const deals: MinDeal[] = [
    makeDeal("d1", "signed", 8, 24000),
    makeDeal("d2", "ntp_approved", 10, 30000),
    makeDeal("d3", "installed", 12, 36000),
    makeDeal("d4", "pto_approved", 6, 18000),
  ];

  it("'signed' column has exactly 1 deal", () => {
    const columns = groupByStage(deals);
    const col = columns.find((c) => c.stage === "signed")!;
    expect(col.totalCount).toBe(1);
  });

  it("'ntp_approved' column has exactly 1 deal", () => {
    const columns = groupByStage(deals);
    const col = columns.find((c) => c.stage === "ntp_approved")!;
    expect(col.totalCount).toBe(1);
  });

  it("'installed' column has exactly 1 deal", () => {
    const columns = groupByStage(deals);
    const col = columns.find((c) => c.stage === "installed")!;
    expect(col.totalCount).toBe(1);
  });

  it("'pto_approved' column has exactly 1 deal", () => {
    const columns = groupByStage(deals);
    const col = columns.find((c) => c.stage === "pto_approved")!;
    expect(col.totalCount).toBe(1);
  });

  it("stages not in the deal list have totalCount = 0", () => {
    const columns = groupByStage(deals);
    const emptyStages = [
      "pre_engineering",
      "engineering_complete",
      "ntp_submitted",
      "permit_submitted",
      "permit_approved",
      "installation_scheduled",
      "inspection_passed",
      "pto_submitted",
    ];
    emptyStages.forEach((stage) => {
      const col = columns.find((c) => c.stage === stage)!;
      expect(col.totalCount).toBe(0);
    });
  });

  it("total deal count across all columns equals 4", () => {
    const columns = groupByStage(deals);
    const total = columns.reduce((s, c) => s + c.totalCount, 0);
    expect(total).toBe(4);
  });
});

// ─── Cancelled deals are excluded ────────────────────────────────────────────

describe("groupByStage — cancelled deals are not in any column", () => {
  it("a cancelled deal does not appear in any column", () => {
    const deal = makeDeal("d-cancel", "cancelled", 10, 30000);
    const columns = groupByStage([deal]);
    const totalCount = columns.reduce((s, c) => s + c.totalCount, 0);
    expect(totalCount).toBe(0);
  });

  it("all columns remain empty when only a cancelled deal is provided", () => {
    const deal = makeDeal("d-cancel", "cancelled", 10, 30000);
    const columns = groupByStage([deal]);
    columns.forEach((col) => {
      expect(col.deals).toHaveLength(0);
      expect(col.totalKw).toBe(0);
      expect(col.totalValue).toBe(0);
    });
  });
});

// ─── Column order matches STAGE_ORDER exactly ─────────────────────────────────

describe("groupByStage — column order", () => {
  it("columns are returned in STAGE_ORDER sequence", () => {
    const columns = groupByStage([]);
    columns.forEach((col, idx) => {
      expect(col.stage).toBe(STAGE_ORDER[idx]);
    });
  });

  it("first column is 'signed'", () => {
    const columns = groupByStage([]);
    expect(columns[0].stage).toBe("signed");
  });

  it("last column is 'pto_approved'", () => {
    const columns = groupByStage([]);
    expect(columns[11].stage).toBe("pto_approved");
  });

  it("'installed' is at index 8", () => {
    const columns = groupByStage([]);
    expect(columns[8].stage).toBe("installed");
  });
});

// ─── totalKw: null systemSizeKw counts as 0 ───────────────────────────────────

describe("groupByStage — totalKw null handling", () => {
  it("null systemSizeKw is treated as 0 in totalKw", () => {
    const deal = makeDeal("d1", "signed", null, null);
    const columns = groupByStage([deal]);
    expect(columns[0].totalKw).toBe(0);
  });

  it("mix of null and numeric systemSizeKw sums correctly", () => {
    const deals: MinDeal[] = [
      makeDeal("d1", "signed", 8, null),
      makeDeal("d2", "signed", null, null),
      makeDeal("d3", "signed", 5, null),
    ];
    const columns = groupByStage(deals);
    expect(columns[0].totalKw).toBe(13);
  });

  it("all-null systemSizeKw yields totalKw = 0", () => {
    const deals: MinDeal[] = [
      makeDeal("d1", "permit_approved", null, null),
      makeDeal("d2", "permit_approved", null, null),
    ];
    const columns = groupByStage(deals);
    const col = columns.find((c) => c.stage === "permit_approved")!;
    expect(col.totalKw).toBe(0);
  });
});

// ─── totalValue: null epcValue counts as 0 ───────────────────────────────────

describe("groupByStage — totalValue null handling", () => {
  it("null epcValue is treated as 0 in totalValue", () => {
    const deal = makeDeal("d1", "signed", null, null);
    const columns = groupByStage([deal]);
    expect(columns[0].totalValue).toBe(0);
  });

  it("mix of null and numeric epcValue sums correctly", () => {
    const deals: MinDeal[] = [
      makeDeal("d1", "installed", 8, 24000),
      makeDeal("d2", "installed", 10, null),
      makeDeal("d3", "installed", 6, 18000),
    ];
    const columns = groupByStage(deals);
    const col = columns.find((c) => c.stage === "installed")!;
    expect(col.totalValue).toBe(42000);
  });

  it("all-null epcValue yields totalValue = 0", () => {
    const deals: MinDeal[] = [
      makeDeal("d1", "ntp_approved", null, null),
      makeDeal("d2", "ntp_approved", null, null),
    ];
    const columns = groupByStage(deals);
    const col = columns.find((c) => c.stage === "ntp_approved")!;
    expect(col.totalValue).toBe(0);
  });
});

// ─── Two deals in the same stage ─────────────────────────────────────────────

describe("groupByStage — two deals in same stage", () => {
  const deals: MinDeal[] = [
    makeDeal("d1", "permit_submitted", 8, 24000),
    makeDeal("d2", "permit_submitted", 10, 30000),
  ];

  it("totalCount = 2", () => {
    const columns = groupByStage(deals);
    const col = columns.find((c) => c.stage === "permit_submitted")!;
    expect(col.totalCount).toBe(2);
  });

  it("deals array has both deal objects", () => {
    const columns = groupByStage(deals);
    const col = columns.find((c) => c.stage === "permit_submitted")!;
    expect(col.deals).toHaveLength(2);
  });

  it("totalKw sums both deals (8 + 10 = 18)", () => {
    const columns = groupByStage(deals);
    const col = columns.find((c) => c.stage === "permit_submitted")!;
    expect(col.totalKw).toBe(18);
  });

  it("totalValue sums both deals (24000 + 30000 = 54000)", () => {
    const columns = groupByStage(deals);
    const col = columns.find((c) => c.stage === "permit_submitted")!;
    expect(col.totalValue).toBe(54000);
  });

  it("all other columns remain empty", () => {
    const columns = groupByStage(deals);
    columns
      .filter((c) => c.stage !== "permit_submitted")
      .forEach((col) => expect(col.totalCount).toBe(0));
  });
});
