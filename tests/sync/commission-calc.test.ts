/**
 * P0 — Commission calculation tests
 * Verifies calcSolarCommission matches the tiered rate structure in COMMISSION_RULES.
 *
 * Tiers:
 *   ≤ 8 kW   → $0.60/W
 *   ≤ 12 kW  → $0.55/W
 *   > 12 kW  → $0.50/W
 * Battery: $500 flat per unit
 */

import { describe, it, expect } from "vitest";
import { calcSolarCommission } from "@/lib/commission";

describe("calcSolarCommission — solar tiers (no batteries)", () => {
  it("8 kW, 0 batteries → $4,800 (8000W × $0.60)", () => {
    expect(calcSolarCommission(8, 0)).toBe(4800);
  });

  it("8.01 kW, 0 batteries → $4,405.50 (8010W × $0.55, falls into ≤12 kW tier)", () => {
    expect(calcSolarCommission(8.01, 0)).toBe(4405.5);
  });

  it("12 kW, 0 batteries → $6,600 (12000W × $0.55)", () => {
    expect(calcSolarCommission(12, 0)).toBe(6600);
  });

  it("12.01 kW, 0 batteries → $6,005 (12010W × $0.50, falls into >12 kW tier)", () => {
    expect(calcSolarCommission(12.01, 0)).toBe(6005);
  });

  it("0 kW, 0 batteries → $0", () => {
    expect(calcSolarCommission(0, 0)).toBe(0);
  });

  it("fractional kW: 7.5 kW → $4,500 (7500W × $0.60)", () => {
    expect(calcSolarCommission(7.5, 0)).toBe(4500);
  });

  it("15 kW, 0 batteries → $7,500 (15000W × $0.50)", () => {
    expect(calcSolarCommission(15, 0)).toBe(7500);
  });

  it("very large system: 20 kW → $10,000 (20000W × $0.50)", () => {
    expect(calcSolarCommission(20, 0)).toBe(10000);
  });
});

describe("calcSolarCommission — battery bonus", () => {
  it("0 kW, 3 batteries → $1,500 (battery-only deal)", () => {
    expect(calcSolarCommission(0, 3)).toBe(1500);
  });

  it("10 kW, 2 batteries → $5,500 + $1,000 = $6,500", () => {
    // 10000W × $0.55 = $5,500; 2 batteries × $500 = $1,000
    expect(calcSolarCommission(10, 2)).toBe(6500);
  });

  it("15 kW, 1 battery → $7,500 + $500 = $8,000", () => {
    // 15000W × $0.50 = $7,500; 1 battery × $500 = $500
    expect(calcSolarCommission(15, 1)).toBe(8000);
  });
});

describe("calcSolarCommission — default batteries parameter", () => {
  it("calling with only kW (no batteries arg) defaults to 0 batteries", () => {
    expect(calcSolarCommission(8)).toBe(4800);
  });
});
