"use client";

import { useState, useMemo } from "react";
import { Info } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

// ─── Rate tables ──────────────────────────────────────────────────────────────

const ROOF_TYPES = [
  "Asphalt Shingles",
  "Metal Roofing",
  "Concrete Tile",
  "Clay Tile",
  "Flat/Modified Bitumen",
] as const;

type RoofType = (typeof ROOF_TYPES)[number];

const RATES: Record<RoofType, number> = {
  "Asphalt Shingles":      4.5,
  "Metal Roofing":         8.0,
  "Concrete Tile":         6.5,
  "Clay Tile":             9.0,
  "Flat/Modified Bitumen": 5.5,
};

const ROOF_CONDITIONS = [
  "Good (minor repairs)",
  "Fair (moderate repairs)",
  "Poor (full replacement)",
] as const;

type RoofCondition = (typeof ROOF_CONDITIONS)[number];

const CONDITION_MULTIPLIER: Record<RoofCondition, number> = {
  "Good (minor repairs)":   0.3,
  "Fair (moderate repairs)": 0.6,
  "Poor (full replacement)": 1.0,
};

// ─── RoofCalculator ───────────────────────────────────────────────────────────

export function RoofCalculator() {
  const [roofArea,      setRoofArea]      = useState<number>(1500);
  const [roofType,      setRoofType]      = useState<RoofType>("Asphalt Shingles");
  const [roofCondition, setRoofCondition] = useState<RoofCondition>("Poor (full replacement)");

  const { materialCost, laborEst, total } = useMemo(() => {
    const base         = roofArea * RATES[roofType];
    const materialCost = base * CONDITION_MULTIPLIER[roofCondition];
    const laborEst     = materialCost * 0.4;
    const total        = materialCost + laborEst;
    return { materialCost, laborEst, total };
  }, [roofArea, roofType, roofCondition]);

  return (
    <div className="bg-white rounded-lg shadow-sm border border-[#e8ecf4] overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#e8ecf4] bg-[#F4F6FB]">
        <h2 className="text-sm font-semibold text-[#0D1654]">Roof Cost Estimator</h2>
        <p className="text-xs text-[#5A6070] mt-0.5">
          Client-side calculator — no API calls required
        </p>
      </div>

      <div className="p-5 space-y-6">
        {/* Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Roof Area */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#5A6070]">
              Roof Area (sq ft)
            </label>
            <input
              type="number"
              min={100}
              max={50000}
              step={10}
              value={roofArea}
              onChange={(e) =>
                setRoofArea(Math.max(100, Math.min(50000, parseFloat(e.target.value) || 100)))
              }
              className="w-full rounded-lg border border-[#e8ecf4] bg-[#F4F6FB] px-3 py-2 text-sm text-[#0D1654] focus:outline-none focus:ring-2 focus:ring-[#E88B0C]/30 focus:border-[#E88B0C]"
            />
          </div>

          {/* Roof Type */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#5A6070]">
              Roof Type
            </label>
            <select
              value={roofType}
              onChange={(e) => setRoofType(e.target.value as RoofType)}
              className="w-full rounded-lg border border-[#e8ecf4] bg-[#F4F6FB] px-3 py-2 text-sm text-[#0D1654] focus:outline-none focus:ring-2 focus:ring-[#E88B0C]/30 focus:border-[#E88B0C]"
            >
              {ROOF_TYPES.map((rt) => (
                <option key={rt} value={rt}>{rt}</option>
              ))}
            </select>
          </div>

          {/* Roof Condition */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#5A6070]">
              Roof Condition
            </label>
            <select
              value={roofCondition}
              onChange={(e) => setRoofCondition(e.target.value as RoofCondition)}
              className="w-full rounded-lg border border-[#e8ecf4] bg-[#F4F6FB] px-3 py-2 text-sm text-[#0D1654] focus:outline-none focus:ring-2 focus:ring-[#E88B0C]/30 focus:border-[#E88B0C]"
            >
              {ROOF_CONDITIONS.map((rc) => (
                <option key={rc} value={rc}>{rc}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Rate reference row */}
        <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 bg-[#F4F6FB] rounded-lg border border-[#e8ecf4]">
          <span className="text-xs text-[#5A6070]">
            Base rate for <span className="font-semibold text-[#0D1654]">{roofType}</span>:{" "}
            <span className="font-mono font-semibold text-[#E88B0C]">
              ${RATES[roofType].toFixed(2)}/sq ft
            </span>
          </span>
          <span className="text-xs text-[#5A6070]/60">·</span>
          <span className="text-xs text-[#5A6070]">
            Condition multiplier:{" "}
            <span className="font-semibold text-[#0D1654]">
              {(CONDITION_MULTIPLIER[roofCondition] * 100).toFixed(0)}%
            </span>
          </span>
          <span className="text-xs text-[#5A6070]/60">·</span>
          <span className="text-xs text-[#5A6070]">
            Area:{" "}
            <span className="font-semibold text-[#0D1654]">
              {roofArea.toLocaleString()} sq ft
            </span>
          </span>
        </div>

        {/* Results */}
        <div className="rounded-xl border border-[#e8ecf4] overflow-hidden">
          <div className="divide-y divide-[#e8ecf4]">
            <div className="flex items-center justify-between px-5 py-3.5">
              <span className="text-sm text-[#5A6070]">Material Cost</span>
              <span className="text-sm font-semibold text-[#0D1654]">
                {formatCurrency(materialCost)}
              </span>
            </div>
            <div className="flex items-center justify-between px-5 py-3.5">
              <span className="text-sm text-[#5A6070]">Labor Est. (40% of material)</span>
              <span className="text-sm font-semibold text-[#0D1654]">
                {formatCurrency(laborEst)}
              </span>
            </div>
            <div className="flex items-center justify-between px-5 py-5 bg-[#E88B0C]/5">
              <span className="text-base font-bold text-[#0D1654]">Total Estimate</span>
              <span className="text-2xl font-bold text-[#E88B0C]">
                {formatCurrency(total)}
              </span>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="flex items-start gap-2.5 p-3.5 bg-[#F4F6FB] rounded-lg border border-[#e8ecf4]">
          <Info className="h-4 w-4 text-[#5A6070]/60 shrink-0 mt-0.5" />
          <p className="text-xs text-[#5A6070]">
            This is an estimate only. Final pricing subject to site inspection.
          </p>
        </div>
      </div>
    </div>
  );
}
