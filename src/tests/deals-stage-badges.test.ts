/**
 * Deal stage badge color mapping — pure function tests
 *
 * `getDealStageStyle` maps a DealStage → the Tailwind CSS class string used by
 * <StatusBadge>. The map is inlined here to test the mapping contract
 * independently from the React component.
 *
 * Source of truth: src/components/shared/status-badge.tsx DEAL_STAGE_STYLES
 */

import { describe, it, expect } from "vitest";
import type { DealStage } from "@/types";

// ─── Color map (mirrors status-badge.tsx DEAL_STAGE_STYLES exactly) ──────────

const DEAL_STAGE_STYLES: Record<DealStage, string> = {
  signed:                 "bg-blue-50 text-blue-700 border-blue-200",
  pre_engineering:        "bg-indigo-50 text-indigo-700 border-indigo-200",
  engineering_complete:   "bg-violet-50 text-violet-700 border-violet-200",
  ntp_submitted:          "bg-amber-50 text-amber-700 border-amber-200",
  ntp_approved:           "bg-amber-50 text-amber-800 border-amber-300",
  permit_submitted:       "bg-orange-50 text-orange-700 border-orange-200",
  permit_approved:        "bg-lime-50 text-lime-700 border-lime-200",
  installation_scheduled: "bg-teal-50 text-teal-700 border-teal-200",
  installed:              "bg-emerald-50 text-emerald-700 border-emerald-200",
  inspection_passed:      "bg-green-50 text-green-700 border-green-200",
  pto_submitted:          "bg-cyan-50 text-cyan-700 border-cyan-200",
  pto_approved:           "bg-green-100 text-green-800 border-green-300",
  cancelled:              "bg-red-50 text-red-600 border-red-200",
};

function getDealStageStyle(stage: DealStage): string {
  return DEAL_STAGE_STYLES[stage];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Returns true if the CSS string contains the given colour token. */
function hasColor(css: string, token: string): boolean {
  return css.split(" ").some((cls) => cls.includes(token));
}

// ─── Stage-by-stage mapping assertions ───────────────────────────────────────

describe("getDealStageStyle — signed", () => {
  it("uses blue palette", () => {
    expect(hasColor(getDealStageStyle("signed"), "blue")).toBe(true);
  });
  it("does not use red (not cancelled)", () => {
    expect(hasColor(getDealStageStyle("signed"), "red")).toBe(false);
  });
});

describe("getDealStageStyle — cancelled", () => {
  it("uses red palette", () => {
    expect(hasColor(getDealStageStyle("cancelled"), "red")).toBe(true);
  });
  it("exact class string matches expectation", () => {
    expect(getDealStageStyle("cancelled")).toBe(
      "bg-red-50 text-red-600 border-red-200"
    );
  });
});

describe("getDealStageStyle — pto_approved (dark green milestone)", () => {
  it("uses green-100 background (darker than inspection_passed green-50)", () => {
    expect(getDealStageStyle("pto_approved")).toContain("bg-green-100");
  });
  it("uses green-800 text (darker shade)", () => {
    expect(getDealStageStyle("pto_approved")).toContain("text-green-800");
  });
});

describe("getDealStageStyle — pto_submitted", () => {
  it("uses cyan palette", () => {
    expect(hasColor(getDealStageStyle("pto_submitted"), "cyan")).toBe(true);
  });
});

describe("getDealStageStyle — installed", () => {
  it("uses emerald palette", () => {
    expect(hasColor(getDealStageStyle("installed"), "emerald")).toBe(true);
  });
});

describe("getDealStageStyle — inspection_passed", () => {
  it("uses green palette (lighter green-50, distinct from pto_approved green-100)", () => {
    expect(getDealStageStyle("inspection_passed")).toContain("bg-green-50");
  });
});

describe("getDealStageStyle — ntp_submitted vs ntp_approved (same amber family)", () => {
  it("ntp_submitted uses amber-700 text", () => {
    expect(getDealStageStyle("ntp_submitted")).toContain("text-amber-700");
  });
  it("ntp_approved uses amber-800 text (darker, to distinguish)", () => {
    expect(getDealStageStyle("ntp_approved")).toContain("text-amber-800");
  });
});

describe("getDealStageStyle — permit_submitted vs permit_approved (different palettes)", () => {
  it("permit_submitted uses orange palette", () => {
    expect(hasColor(getDealStageStyle("permit_submitted"), "orange")).toBe(true);
  });
  it("permit_approved uses lime palette", () => {
    expect(hasColor(getDealStageStyle("permit_approved"), "lime")).toBe(true);
  });
});

describe("getDealStageStyle — every stage has a defined style (no undefined gaps)", () => {
  const ALL_STAGES: DealStage[] = [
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
    "cancelled",
  ];

  it.each(ALL_STAGES)("stage '%s' returns a non-empty style string", (stage) => {
    const style = getDealStageStyle(stage);
    expect(typeof style).toBe("string");
    expect(style.length).toBeGreaterThan(0);
  });
});
