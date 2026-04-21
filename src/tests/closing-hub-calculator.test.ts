/**
 * Closing Hub commission calculator — business logic tests
 *
 * Solar commission tiers (from COMMISSION_RULES):
 *   ≤  8 kW  → $0.60/W
 *   ≤ 12 kW  → $0.55/W
 *   > 12 kW  → $0.50/W
 * Battery: flat $500 per unit added on top of solar amount.
 *
 * Override constants (FastTrack tab):
 *   firstLine  = $0.10/W on mentored rep's deals
 *   secondLine = $300 flat per deal
 */

import { describe, it, expect } from "vitest";
import { calcSolarCommission, COMMISSION_RULES } from "@/lib/commission";

// ─── Full calculator scenarios (sales rep inputs) ─────────────────────────────

describe("calcSolarCommission — full sales-rep scenarios", () => {
  it("6 kW, 0 batteries → $3,600  (6000 × $0.60)", () => {
    expect(calcSolarCommission(6, 0)).toBe(3600);
  });

  it("8 kW, 0 batteries → $4,800  (tier boundary, 8000 × $0.60)", () => {
    expect(calcSolarCommission(8, 0)).toBe(4800);
  });

  it("8 kW, 1 battery  → $5,300  ($4,800 + $500)", () => {
    expect(calcSolarCommission(8, 1)).toBe(5300);
  });

  it("8 kW, 2 batteries → $5,800  ($4,800 + $1,000)", () => {
    expect(calcSolarCommission(8, 2)).toBe(5800);
  });

  it("10 kW, 0 batteries → $5,500  (10000 × $0.55)", () => {
    expect(calcSolarCommission(10, 0)).toBe(5500);
  });

  it("12 kW, 0 batteries → $6,600  (tier boundary, 12000 × $0.55)", () => {
    expect(calcSolarCommission(12, 0)).toBe(6600);
  });

  it("12.5 kW, 0 batteries → $6,250  (12500 × $0.50, crosses into top tier)", () => {
    expect(calcSolarCommission(12.5, 0)).toBe(6250);
  });

  it("15 kW, 2 batteries → $8,500  ($7,500 + $1,000)", () => {
    expect(calcSolarCommission(15, 2)).toBe(8500);
  });

  it("20 kW, 0 batteries → $10,000  (20000 × $0.50)", () => {
    expect(calcSolarCommission(20, 0)).toBe(10000);
  });
});

// ─── FastTrack tab — override constants ───────────────────────────────────────

describe("COMMISSION_RULES — FastTrack override constants", () => {
  it("firstLine override is $0.10/W (10¢ per watt)", () => {
    expect(COMMISSION_RULES.overrides.firstLine).toBe(0.10);
  });

  it("secondLine override is $300 flat per deal", () => {
    expect(COMMISSION_RULES.overrides.secondLine).toBe(300);
  });

  it("battery flatRatePerUnit is $500 per battery", () => {
    expect(COMMISSION_RULES.battery.flatRatePerUnit).toBe(500);
  });
});

// ─── Pricing table display values ─────────────────────────────────────────────

describe("calcSolarCommission — pricing table display values", () => {
  it("≤8 kW example: 8 kW, 0 batteries → $4,800", () => {
    expect(calcSolarCommission(8, 0)).toBe(4800);
  });

  it("≤12 kW example: 12 kW, 0 batteries → $6,600", () => {
    expect(calcSolarCommission(12, 0)).toBe(6600);
  });

  it("10 kW example: 10 kW, 0 batteries → $5,500", () => {
    expect(calcSolarCommission(10, 0)).toBe(5500);
  });
});

// ─── Tier structure sanity checks ────────────────────────────────────────────

describe("COMMISSION_RULES — tier structure", () => {
  it("has exactly 3 solar tiers", () => {
    expect(COMMISSION_RULES.solar.tiers).toHaveLength(3);
  });

  it("first tier covers ≤8 kW at $0.60/W", () => {
    const tier = COMMISSION_RULES.solar.tiers[0];
    expect(tier.maxKw).toBe(8);
    expect(tier.ratePerWatt).toBe(0.60);
  });

  it("second tier covers ≤12 kW at $0.55/W", () => {
    const tier = COMMISSION_RULES.solar.tiers[1];
    expect(tier.maxKw).toBe(12);
    expect(tier.ratePerWatt).toBe(0.55);
  });

  it("third tier covers >12 kW at $0.50/W", () => {
    const tier = COMMISSION_RULES.solar.tiers[2];
    expect(tier.maxKw).toBe(Infinity);
    expect(tier.ratePerWatt).toBe(0.50);
  });
});

// ─── Battery math ─────────────────────────────────────────────────────────────

describe("calcSolarCommission — battery bonus is strictly additive", () => {
  it("each additional battery adds exactly $500", () => {
    const base = calcSolarCommission(10, 0);
    expect(calcSolarCommission(10, 1)).toBe(base + 500);
    expect(calcSolarCommission(10, 2)).toBe(base + 1000);
    expect(calcSolarCommission(10, 3)).toBe(base + 1500);
  });

  it("battery bonus is the same across tiers", () => {
    const delta1 = calcSolarCommission(6, 1)  - calcSolarCommission(6, 0);
    const delta2 = calcSolarCommission(10, 1) - calcSolarCommission(10, 0);
    const delta3 = calcSolarCommission(15, 1) - calcSolarCommission(15, 0);
    expect(delta1).toBe(500);
    expect(delta2).toBe(500);
    expect(delta3).toBe(500);
  });
});
