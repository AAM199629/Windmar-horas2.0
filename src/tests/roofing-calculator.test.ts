import { describe, it, expect } from "vitest";

// ---------------------------------------------------------------------------
// Inline helpers (mirror Quotes page logic)
// ---------------------------------------------------------------------------

const RATES: Record<string, number> = {
  "Asphalt Shingles": 4.5,
  "Metal Roofing": 8.0,
  "Concrete Tile": 6.5,
  "Clay Tile": 9.0,
  "Flat/Modified Bitumen": 5.5,
};

const CONDITION_MULTIPLIER: Record<string, number> = {
  "Good (minor repairs)": 0.3,
  "Fair (moderate repairs)": 0.6,
  "Poor (full replacement)": 1.0,
};

function calcRoofEstimate(
  area: number,
  roofType: string,
  condition: string
): { materialCost: number; laborCost: number; totalCost: number } {
  const rate = RATES[roofType] ?? 0;
  const multiplier = CONDITION_MULTIPLIER[condition] ?? 1;
  const materialCost = Math.round(area * rate * multiplier * 100) / 100;
  const laborCost = Math.round(materialCost * 0.4 * 100) / 100;
  const totalCost = Math.round((materialCost + laborCost) * 100) / 100;
  return { materialCost, laborCost, totalCost };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("calcRoofEstimate — core cases", () => {
  it("1000 sq ft Asphalt Shingles, Poor → material=$4,500, labor=$1,800, total=$6,300", () => {
    const result = calcRoofEstimate(1000, "Asphalt Shingles", "Poor (full replacement)");
    expect(result.materialCost).toBe(4500);
    expect(result.laborCost).toBe(1800);
    expect(result.totalCost).toBe(6300);
  });

  it("1000 sq ft Metal Roofing, Good (30%) → material=$2,400, labor=$960, total=$3,360", () => {
    const result = calcRoofEstimate(1000, "Metal Roofing", "Good (minor repairs)");
    expect(result.materialCost).toBe(2400);
    expect(result.laborCost).toBe(960);
    expect(result.totalCost).toBe(3360);
  });

  it("1000 sq ft Clay Tile, Fair (60%) → material=$5,400, labor=$2,160, total=$7,560", () => {
    const result = calcRoofEstimate(1000, "Clay Tile", "Fair (moderate repairs)");
    expect(result.materialCost).toBe(5400);
    expect(result.laborCost).toBe(2160);
    expect(result.totalCost).toBe(7560);
  });

  it("500 sq ft Flat/Modified Bitumen, Poor → material=$2,750, labor=$1,100, total=$3,850", () => {
    const result = calcRoofEstimate(500, "Flat/Modified Bitumen", "Poor (full replacement)");
    expect(result.materialCost).toBe(2750);
    expect(result.laborCost).toBe(1100);
    expect(result.totalCost).toBe(3850);
  });
});

describe("calcRoofEstimate — edge cases", () => {
  it("0 sq ft → all zeros", () => {
    const result = calcRoofEstimate(0, "Asphalt Shingles", "Poor (full replacement)");
    expect(result.materialCost).toBe(0);
    expect(result.laborCost).toBe(0);
    expect(result.totalCost).toBe(0);
  });

  it("unknown roofType → rate defaults to 0, all zeros", () => {
    const result = calcRoofEstimate(1000, "Unknown Material", "Poor (full replacement)");
    expect(result.materialCost).toBe(0);
    expect(result.laborCost).toBe(0);
    expect(result.totalCost).toBe(0);
  });
});

describe("calcRoofEstimate — invariants", () => {
  it("labor is always 40% of material cost", () => {
    const cases = [
      { area: 1200, roofType: "Concrete Tile", condition: "Fair (moderate repairs)" },
      { area: 800, roofType: "Metal Roofing", condition: "Good (minor repairs)" },
      { area: 2000, roofType: "Clay Tile", condition: "Poor (full replacement)" },
    ];
    for (const c of cases) {
      const result = calcRoofEstimate(c.area, c.roofType, c.condition);
      expect(result.laborCost).toBeCloseTo(result.materialCost * 0.4, 2);
    }
  });

  it("total is always material + labor", () => {
    const cases = [
      { area: 1000, roofType: "Asphalt Shingles", condition: "Good (minor repairs)" },
      { area: 500, roofType: "Clay Tile", condition: "Fair (moderate repairs)" },
      { area: 1500, roofType: "Flat/Modified Bitumen", condition: "Poor (full replacement)" },
    ];
    for (const c of cases) {
      const result = calcRoofEstimate(c.area, c.roofType, c.condition);
      expect(result.totalCost).toBeCloseTo(result.materialCost + result.laborCost, 2);
    }
  });
});

describe("calcRoofEstimate — all types with Poor condition (multiplier=1.0) → full rate applied", () => {
  it("Asphalt Shingles, Poor → rate $4.50/sqft applied in full", () => {
    const result = calcRoofEstimate(1000, "Asphalt Shingles", "Poor (full replacement)");
    expect(result.materialCost).toBe(1000 * 4.5 * 1.0);
  });

  it("Metal Roofing, Poor → rate $8.00/sqft applied in full", () => {
    const result = calcRoofEstimate(1000, "Metal Roofing", "Poor (full replacement)");
    expect(result.materialCost).toBe(1000 * 8.0 * 1.0);
  });

  it("Concrete Tile, Poor → rate $6.50/sqft applied in full", () => {
    const result = calcRoofEstimate(1000, "Concrete Tile", "Poor (full replacement)");
    expect(result.materialCost).toBe(1000 * 6.5 * 1.0);
  });

  it("Clay Tile, Poor → rate $9.00/sqft applied in full", () => {
    const result = calcRoofEstimate(1000, "Clay Tile", "Poor (full replacement)");
    expect(result.materialCost).toBe(1000 * 9.0 * 1.0);
  });

  it("Flat/Modified Bitumen, Poor → rate $5.50/sqft applied in full", () => {
    const result = calcRoofEstimate(1000, "Flat/Modified Bitumen", "Poor (full replacement)");
    expect(result.materialCost).toBe(1000 * 5.5 * 1.0);
  });
});
