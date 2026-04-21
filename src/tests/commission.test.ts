/**
 * Commission calculation — business logic tests
 *
 * Solar commission tiers (from COMMISSION_RULES):
 *   ≤  8 kW  → $0.60/W  (commission = kW × 1000 × 0.60)
 *   ≤ 12 kW  → $0.55/W
 *   > 12 kW  → $0.50/W
 * Battery: flat $500 per unit, added on top of solar amount.
 */

import { describe, it, expect } from "vitest";
import { calcSolarCommission } from "@/lib/commission";

// ─── Tier boundary tests ──────────────────────────────────────────────────────

describe("calcSolarCommission — tier boundaries (no batteries)", () => {
  it("8 kW, 0 batteries → $4,800  (8000 W × $0.60, at ≤8 kW ceiling)", () => {
    expect(calcSolarCommission(8, 0)).toBe(4800);
  });

  it("12 kW, 0 batteries → $6,600  (12000 W × $0.55, at ≤12 kW ceiling)", () => {
    expect(calcSolarCommission(12, 0)).toBe(6600);
  });

  it("15 kW, 0 batteries → $7,500  (15000 W × $0.50, >12 kW tier)", () => {
    expect(calcSolarCommission(15, 0)).toBe(7500);
  });
});

// ─── Battery bonus ────────────────────────────────────────────────────────────

describe("calcSolarCommission — battery bonus ($500 per unit)", () => {
  it("8 kW, 2 batteries → $5,800  ($4,800 solar + $1,000 batteries)", () => {
    expect(calcSolarCommission(8, 2)).toBe(5800);
  });
});

// ─── Edge cases ───────────────────────────────────────────────────────────────

describe("calcSolarCommission — edge cases", () => {
  it("0 kW, 0 batteries → $0", () => {
    expect(calcSolarCommission(0, 0)).toBe(0);
  });

  it("calling with only kW (batteries defaults to 0) → same as passing 0 explicitly", () => {
    expect(calcSolarCommission(8)).toBe(calcSolarCommission(8, 0));
  });
});
