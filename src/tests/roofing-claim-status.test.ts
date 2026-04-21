import { describe, it, expect } from "vitest";

// ---------------------------------------------------------------------------
// Inline helpers
// ---------------------------------------------------------------------------

type ClaimStatus = "pending" | "in_progress" | "approved" | "denied";

const VALID_TRANSITIONS: Record<ClaimStatus, ClaimStatus[]> = {
  pending: ["in_progress", "denied"],
  in_progress: ["approved", "denied"],
  approved: [], // terminal state
  denied: ["pending"], // can reopen
};

function canTransition(from: ClaimStatus, to: ClaimStatus): boolean {
  return VALID_TRANSITIONS[from].includes(to);
}

function isTerminal(status: ClaimStatus): boolean {
  return VALID_TRANSITIONS[status].length === 0;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("canTransition — valid moves", () => {
  it("pending → in_progress is valid", () => {
    expect(canTransition("pending", "in_progress")).toBe(true);
  });

  it("in_progress → approved is valid", () => {
    expect(canTransition("in_progress", "approved")).toBe(true);
  });

  it("in_progress → denied is valid", () => {
    expect(canTransition("in_progress", "denied")).toBe(true);
  });

  it("denied → pending is valid (reopen)", () => {
    expect(canTransition("denied", "pending")).toBe(true);
  });
});

describe("canTransition — invalid moves", () => {
  it("pending → approved is invalid (skip step)", () => {
    expect(canTransition("pending", "approved")).toBe(false);
  });

  it("approved → pending is invalid (terminal state)", () => {
    expect(canTransition("approved", "pending")).toBe(false);
  });

  it("approved → in_progress is invalid (terminal state)", () => {
    expect(canTransition("approved", "in_progress")).toBe(false);
  });

  it("approved → denied is invalid (terminal state)", () => {
    expect(canTransition("approved", "denied")).toBe(false);
  });

  it("denied → approved is invalid", () => {
    expect(canTransition("denied", "approved")).toBe(false);
  });

  it("denied → in_progress is invalid", () => {
    expect(canTransition("denied", "in_progress")).toBe(false);
  });
});

describe("canTransition — self-transitions are invalid", () => {
  const statuses: ClaimStatus[] = ["pending", "in_progress", "approved", "denied"];

  for (const status of statuses) {
    it(`${status} → ${status} is invalid (no self-transition)`, () => {
      expect(canTransition(status, status)).toBe(false);
    });
  }
});

describe("isTerminal", () => {
  it('isTerminal("approved") → true', () => {
    expect(isTerminal("approved")).toBe(true);
  });

  it('isTerminal("pending") → false', () => {
    expect(isTerminal("pending")).toBe(false);
  });

  it('isTerminal("in_progress") → false', () => {
    expect(isTerminal("in_progress")).toBe(false);
  });

  it('isTerminal("denied") → false (can reopen)', () => {
    expect(isTerminal("denied")).toBe(false);
  });
});
