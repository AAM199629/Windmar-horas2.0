/**
 * Pipeline stage move validation — unit tests
 *
 * Tests the pure validateMove function that guards drag-and-drop
 * and API-level stage transitions in the Kanban pipeline.
 */

import { describe, it, expect } from "vitest";

// ─── Types ────────────────────────────────────────────────────────────────────

type DealStage =
  | "signed"
  | "pre_engineering"
  | "engineering_complete"
  | "ntp_submitted"
  | "ntp_approved"
  | "permit_submitted"
  | "permit_approved"
  | "installation_scheduled"
  | "installed"
  | "inspection_passed"
  | "pto_submitted"
  | "pto_approved"
  | "cancelled";

interface MoveValidationResult {
  valid: boolean;
  error?: string;
}

// ─── Implementation under test ────────────────────────────────────────────────

function validateMove(
  currentStage: DealStage,
  newStage: DealStage,
  isCancelled: boolean
): MoveValidationResult {
  if (isCancelled) return { valid: false, error: "Cannot move a cancelled deal" };
  if (newStage === "cancelled") return { valid: false, error: "Use the cancellation flow to cancel a deal" };
  if (currentStage === newStage) return { valid: false, error: "Deal is already in this stage" };
  return { valid: true };
}

// ─── Valid forward move ───────────────────────────────────────────────────────

describe("validateMove — valid forward move", () => {
  it("signed → pre_engineering is valid", () => {
    const result = validateMove("signed", "pre_engineering", false);
    expect(result.valid).toBe(true);
  });

  it("valid result has no error property set", () => {
    const result = validateMove("signed", "pre_engineering", false);
    expect(result.error).toBeUndefined();
  });

  it("pre_engineering → engineering_complete is valid", () => {
    const result = validateMove("pre_engineering", "engineering_complete", false);
    expect(result.valid).toBe(true);
  });

  it("ntp_approved → permit_submitted is valid", () => {
    const result = validateMove("ntp_approved", "permit_submitted", false);
    expect(result.valid).toBe(true);
  });

  it("permit_approved → installation_scheduled is valid", () => {
    const result = validateMove("permit_approved", "installation_scheduled", false);
    expect(result.valid).toBe(true);
  });

  it("installation_scheduled → installed is valid", () => {
    const result = validateMove("installation_scheduled", "installed", false);
    expect(result.valid).toBe(true);
  });

  it("installed → inspection_passed is valid", () => {
    const result = validateMove("installed", "inspection_passed", false);
    expect(result.valid).toBe(true);
  });

  it("inspection_passed → pto_submitted is valid", () => {
    const result = validateMove("inspection_passed", "pto_submitted", false);
    expect(result.valid).toBe(true);
  });

  it("pto_submitted → pto_approved is valid", () => {
    const result = validateMove("pto_submitted", "pto_approved", false);
    expect(result.valid).toBe(true);
  });
});

// ─── Moving to "cancelled" via the wrong endpoint ────────────────────────────

describe("validateMove — moving to 'cancelled' is always invalid", () => {
  it("signed → cancelled is invalid", () => {
    const result = validateMove("signed", "cancelled", false);
    expect(result.valid).toBe(false);
  });

  it("error message directs user to the cancellation flow", () => {
    const result = validateMove("signed", "cancelled", false);
    expect(result.error).toBe("Use the cancellation flow to cancel a deal");
  });

  it("installed → cancelled is invalid", () => {
    const result = validateMove("installed", "cancelled", false);
    expect(result.valid).toBe(false);
  });

  it("pto_approved → cancelled is invalid", () => {
    const result = validateMove("pto_approved", "cancelled", false);
    expect(result.valid).toBe(false);
  });
});

// ─── Already-cancelled deal cannot be moved ───────────────────────────────────

describe("validateMove — cancelled deal (isCancelled=true) cannot be moved", () => {
  it("cancelled deal → signed is invalid", () => {
    const result = validateMove("cancelled", "signed", true);
    expect(result.valid).toBe(false);
  });

  it("error message is 'Cannot move a cancelled deal'", () => {
    const result = validateMove("cancelled", "signed", true);
    expect(result.error).toBe("Cannot move a cancelled deal");
  });

  it("cancelled deal → pre_engineering is invalid", () => {
    const result = validateMove("cancelled", "pre_engineering", true);
    expect(result.valid).toBe(false);
  });

  it("cancelled deal → pto_approved is invalid", () => {
    const result = validateMove("cancelled", "pto_approved", true);
    expect(result.valid).toBe(false);
  });

  it("isCancelled check takes priority over same-stage check", () => {
    // Even if newStage === currentStage, isCancelled fires first
    const result = validateMove("cancelled", "cancelled", true);
    expect(result.valid).toBe(false);
    expect(result.error).toBe("Cannot move a cancelled deal");
  });
});

// ─── Moving to the same stage is invalid ─────────────────────────────────────

describe("validateMove — moving to the same stage", () => {
  it("signed → signed is invalid", () => {
    const result = validateMove("signed", "signed", false);
    expect(result.valid).toBe(false);
  });

  it("error message is 'Deal is already in this stage'", () => {
    const result = validateMove("signed", "signed", false);
    expect(result.error).toBe("Deal is already in this stage");
  });

  it("installed → installed is invalid", () => {
    const result = validateMove("installed", "installed", false);
    expect(result.valid).toBe(false);
  });

  it("pto_approved → pto_approved is invalid", () => {
    const result = validateMove("pto_approved", "pto_approved", false);
    expect(result.valid).toBe(false);
  });
});

// ─── Backwards moves are allowed (no forward-only restriction) ────────────────

describe("validateMove — backwards moves are valid (no forward-only rule)", () => {
  it("installed → signed is valid (moving backwards is allowed)", () => {
    const result = validateMove("installed", "signed", false);
    expect(result.valid).toBe(true);
  });

  it("pto_approved → pre_engineering is valid", () => {
    const result = validateMove("pto_approved", "pre_engineering", false);
    expect(result.valid).toBe(true);
  });

  it("permit_approved → ntp_submitted is valid", () => {
    const result = validateMove("permit_approved", "ntp_submitted", false);
    expect(result.valid).toBe(true);
  });

  it("inspection_passed → signed is valid", () => {
    const result = validateMove("inspection_passed", "signed", false);
    expect(result.valid).toBe(true);
  });
});

// ─── Large jump forwards ──────────────────────────────────────────────────────

describe("validateMove — large forward jumps are valid", () => {
  it("signed → pto_approved (full pipeline skip) is valid", () => {
    const result = validateMove("signed", "pto_approved", false);
    expect(result.valid).toBe(true);
  });

  it("signed → installed is valid", () => {
    const result = validateMove("signed", "installed", false);
    expect(result.valid).toBe(true);
  });

  it("ntp_submitted → pto_submitted is valid", () => {
    const result = validateMove("ntp_submitted", "pto_submitted", false);
    expect(result.valid).toBe(true);
  });
});
