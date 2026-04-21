/**
 * P0 — Deal stage mapping tests
 * Validates that every Zoho CRM stage string maps to the correct Supabase DealStage enum value.
 */

import { describe, it, expect } from "vitest";
import type { DealStage } from "@/types";

// ─── Stage mapping (mirrors what the Sync Engineer's mapper will implement) ───

const ZOHO_TO_SUPABASE_STAGES: Record<string, DealStage> = {
  "Won (Signed)": "signed",
  "Pre-Engineering": "pre_engineering",
  "Engineering Complete": "engineering_complete",
  "NTP Submitted": "ntp_submitted",
  "NTP Approved": "ntp_approved",
  "Permit Submitted": "permit_submitted",
  "Permit Approved": "permit_approved",
  "Installation Scheduled": "installation_scheduled",
  "Installed": "installed",
  "Inspection Passed": "inspection_passed",
  "PTO Submitted": "pto_submitted",
  "PTO Approved": "pto_approved",
  "Cancelled": "cancelled",
};

// All 13 valid DealStage values from @/types
const ALL_DEAL_STAGES: DealStage[] = [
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

/**
 * mapZohoStage: converts a Zoho CRM stage string to a Supabase DealStage.
 * Returns "signed" as a safe default for unknown stages (rather than crashing).
 */
function mapZohoStage(zohoStage: string): DealStage {
  const mapped = ZOHO_TO_SUPABASE_STAGES[zohoStage];
  if (!mapped) {
    // Return a safe default — callers should log/alert on unknown stages
    return "signed";
  }
  return mapped;
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("ZOHO_TO_SUPABASE_STAGES — individual stage mappings", () => {
  it('maps "Won (Signed)" → "signed"', () => {
    expect(ZOHO_TO_SUPABASE_STAGES["Won (Signed)"]).toBe("signed");
  });

  it('maps "Pre-Engineering" → "pre_engineering"', () => {
    expect(ZOHO_TO_SUPABASE_STAGES["Pre-Engineering"]).toBe("pre_engineering");
  });

  it('maps "Engineering Complete" → "engineering_complete"', () => {
    expect(ZOHO_TO_SUPABASE_STAGES["Engineering Complete"]).toBe("engineering_complete");
  });

  it('maps "NTP Submitted" → "ntp_submitted"', () => {
    expect(ZOHO_TO_SUPABASE_STAGES["NTP Submitted"]).toBe("ntp_submitted");
  });

  it('maps "NTP Approved" → "ntp_approved"', () => {
    expect(ZOHO_TO_SUPABASE_STAGES["NTP Approved"]).toBe("ntp_approved");
  });

  it('maps "Permit Submitted" → "permit_submitted"', () => {
    expect(ZOHO_TO_SUPABASE_STAGES["Permit Submitted"]).toBe("permit_submitted");
  });

  it('maps "Permit Approved" → "permit_approved"', () => {
    expect(ZOHO_TO_SUPABASE_STAGES["Permit Approved"]).toBe("permit_approved");
  });

  it('maps "Installation Scheduled" → "installation_scheduled"', () => {
    expect(ZOHO_TO_SUPABASE_STAGES["Installation Scheduled"]).toBe("installation_scheduled");
  });

  it('maps "Installed" → "installed"', () => {
    expect(ZOHO_TO_SUPABASE_STAGES["Installed"]).toBe("installed");
  });

  it('maps "Inspection Passed" → "inspection_passed"', () => {
    expect(ZOHO_TO_SUPABASE_STAGES["Inspection Passed"]).toBe("inspection_passed");
  });

  it('maps "PTO Submitted" → "pto_submitted"', () => {
    expect(ZOHO_TO_SUPABASE_STAGES["PTO Submitted"]).toBe("pto_submitted");
  });

  it('maps "PTO Approved" → "pto_approved"', () => {
    expect(ZOHO_TO_SUPABASE_STAGES["PTO Approved"]).toBe("pto_approved");
  });

  it('maps "Cancelled" → "cancelled"', () => {
    expect(ZOHO_TO_SUPABASE_STAGES["Cancelled"]).toBe("cancelled");
  });
});

describe("mapZohoStage — unknown stage handling", () => {
  it("returns a sensible default (signed) for an unknown stage string", () => {
    const result = mapZohoStage("Some Unknown Future Stage");
    expect(result).toBe("signed");
  });

  it("does not throw for an empty string stage", () => {
    expect(() => mapZohoStage("")).not.toThrow();
  });

  it("returns a valid DealStage value for any unknown input", () => {
    const result = mapZohoStage("???");
    expect(ALL_DEAL_STAGES).toContain(result);
  });
});

describe("Stage map coverage — all 13 DealStage values are reachable", () => {
  it("stage map output values cover all 13 DealStage enum values", () => {
    const mappedValues = new Set(Object.values(ZOHO_TO_SUPABASE_STAGES));
    for (const stage of ALL_DEAL_STAGES) {
      expect(mappedValues).toContain(stage);
    }
  });

  it("stage map has exactly 13 entries", () => {
    expect(Object.keys(ZOHO_TO_SUPABASE_STAGES)).toHaveLength(13);
  });
});
