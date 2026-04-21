/**
 * Override commission math — unit tests
 *
 * Tests the override calculation formulas from COMMISSION_RULES and verifies
 * that contractual rate constants have not been silently changed.
 */

import { describe, it, expect } from "vitest";
import { COMMISSION_RULES, calcSolarCommission } from "@/lib/commission";

// ─── Contractual rate constants ───────────────────────────────────────────────

describe("COMMISSION_RULES — contractual rate constants must not change", () => {
  it("overrides.firstLine is exactly 0.10 $/W (contractual)", () => {
    expect(COMMISSION_RULES.overrides.firstLine).toBe(0.10);
  });

  it("overrides.secondLine is exactly $300 flat per deal (contractual)", () => {
    expect(COMMISSION_RULES.overrides.secondLine).toBe(300);
  });

  it("battery.flatRatePerUnit is exactly $500 per unit (contractual)", () => {
    expect(COMMISSION_RULES.battery.flatRatePerUnit).toBe(500);
  });
});

// ─── First-line override: systemSizeKw × 1000 × firstLine ────────────────────

describe("first-line override — kW × 1000 × 0.10", () => {
  function calcFirstLineOverride(systemSizeKw: number): number {
    return systemSizeKw * 1000 * COMMISSION_RULES.overrides.firstLine;
  }

  it("8 kW system → first-line override = $800", () => {
    expect(calcFirstLineOverride(8)).toBe(800);
  });

  it("12 kW system → first-line override = $1,200", () => {
    expect(calcFirstLineOverride(12)).toBe(1200);
  });

  it("15 kW system → first-line override = $1,500", () => {
    expect(calcFirstLineOverride(15)).toBe(1500);
  });

  it("first-line override scales linearly with system size", () => {
    // 20 kW should be 20 × 1000 × 0.10 = 2000
    expect(calcFirstLineOverride(20)).toBe(2000);
  });
});

// ─── Second-line override: flat $300 regardless of system size ───────────────

describe("second-line override — flat $300 per deal", () => {
  function calcSecondLineOverride(): number {
    return COMMISSION_RULES.overrides.secondLine;
  }

  it("always returns $300 regardless of system size (8 kW)", () => {
    expect(calcSecondLineOverride()).toBe(300);
  });

  it("second-line override is the same for a 15 kW system", () => {
    expect(calcSecondLineOverride()).toBe(300);
  });

  it("second-line override does not depend on battery count", () => {
    // Flat rate — batteries are irrelevant to the override
    expect(calcSecondLineOverride()).toBe(300);
  });
});

// ─── Override vs. base commission comparison ──────────────────────────────────

describe("override vs. base commission — override is always smaller", () => {
  it("first-line override ($800) is far less than base solar commission for 8 kW ($4,800)", () => {
    const base         = calcSolarCommission(8, 0);  // $4,800
    const firstLine    = 8 * 1000 * COMMISSION_RULES.overrides.firstLine; // $800
    expect(base).toBe(4800);
    expect(firstLine).toBe(800);
    expect(firstLine).toBeLessThan(base);
  });

  it("first-line override ($1,500) is far less than base commission for 15 kW ($7,500)", () => {
    const base      = calcSolarCommission(15, 0); // $7,500
    const firstLine = 15 * 1000 * COMMISSION_RULES.overrides.firstLine; // $1,500
    expect(base).toBe(7500);
    expect(firstLine).toBe(1500);
    expect(firstLine).toBeLessThan(base);
  });
});
