/**
 * Leads appointment filter — month-based date filtering
 *
 * Tests the filterAppointmentsInMonth helper inline.
 * Uses Date.UTC() throughout to avoid local-timezone offset bugs
 * (same UTC correctness pattern as leaderboard-dates.test.ts and
 * deals-filters.test.ts).
 *
 * Invariants:
 *  - start boundary is inclusive (midnight UTC on day 1)
 *  - end boundary is exclusive (midnight UTC on day 1 of the NEXT month)
 *  - null appointmentDate → always excluded
 */

import { describe, it, expect } from "vitest";

// ─── Helper (mirrors /api/leads appointment-calendar logic) ──────────────────

function filterAppointmentsInMonth(
  leads: Array<{ id: string; appointmentDate: string | null }>,
  year: number,
  month: number, // 1-12
): Array<{ id: string; appointmentDate: string }> {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end   = new Date(Date.UTC(year, month, 1));
  return leads
    .filter((l) => {
      if (!l.appointmentDate) return false;
      const d = new Date(l.appointmentDate);
      return d >= start && d < end;
    })
    .map((l) => ({ id: l.id, appointmentDate: l.appointmentDate! }));
}

// ─── Empty input ──────────────────────────────────────────────────────────────

describe("filterAppointmentsInMonth — empty array", () => {
  it("returns empty array", () => {
    const result = filterAppointmentsInMonth([], 2026, 4);
    expect(result).toEqual([]);
  });
});

// ─── Lead in target month ─────────────────────────────────────────────────────

describe("filterAppointmentsInMonth — lead in target month is included", () => {
  it("mid-month appointment is included", () => {
    const leads = [{ id: "a", appointmentDate: "2026-04-15T10:00:00.000Z" }];
    const result = filterAppointmentsInMonth(leads, 2026, 4);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("a");
  });

  it("returned object contains both id and appointmentDate", () => {
    const leads = [{ id: "b", appointmentDate: "2026-04-20T09:00:00.000Z" }];
    const result = filterAppointmentsInMonth(leads, 2026, 4);
    expect(result[0]).toEqual({
      id: "b",
      appointmentDate: "2026-04-20T09:00:00.000Z",
    });
  });
});

// ─── Lead in different month ──────────────────────────────────────────────────

describe("filterAppointmentsInMonth — lead in wrong month is excluded", () => {
  it("appointment in March is excluded when filtering April", () => {
    const leads = [{ id: "c", appointmentDate: "2026-03-25T12:00:00.000Z" }];
    const result = filterAppointmentsInMonth(leads, 2026, 4);
    expect(result).toHaveLength(0);
  });

  it("appointment in May is excluded when filtering April", () => {
    const leads = [{ id: "d", appointmentDate: "2026-05-01T00:00:00.000Z" }];
    const result = filterAppointmentsInMonth(leads, 2026, 4);
    expect(result).toHaveLength(0);
  });

  it("appointment in a different year is excluded", () => {
    const leads = [{ id: "e", appointmentDate: "2025-04-15T10:00:00.000Z" }];
    const result = filterAppointmentsInMonth(leads, 2026, 4);
    expect(result).toHaveLength(0);
  });
});

// ─── Null appointmentDate ─────────────────────────────────────────────────────

describe("filterAppointmentsInMonth — null appointmentDate is excluded", () => {
  it("lead with null appointmentDate is not returned", () => {
    const leads = [{ id: "f", appointmentDate: null }];
    const result = filterAppointmentsInMonth(leads, 2026, 4);
    expect(result).toHaveLength(0);
  });

  it("only non-null in-month leads are returned when mixed with null", () => {
    const leads = [
      { id: "g", appointmentDate: null },
      { id: "h", appointmentDate: "2026-04-10T08:00:00.000Z" },
    ];
    const result = filterAppointmentsInMonth(leads, 2026, 4);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("h");
  });
});

// ─── Boundary: first day of month (inclusive) ─────────────────────────────────

describe("filterAppointmentsInMonth — first day of month boundary (inclusive)", () => {
  it("midnight UTC on day 1 is included", () => {
    const leads = [{ id: "i", appointmentDate: "2026-04-01T00:00:00.000Z" }];
    const result = filterAppointmentsInMonth(leads, 2026, 4);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("i");
  });

  it("1ms after midnight on day 1 is also included", () => {
    const leads = [{ id: "j", appointmentDate: "2026-04-01T00:00:00.001Z" }];
    const result = filterAppointmentsInMonth(leads, 2026, 4);
    expect(result).toHaveLength(1);
  });
});

// ─── Boundary: last day of month (inclusive) ──────────────────────────────────

describe("filterAppointmentsInMonth — last day of month boundary (inclusive)", () => {
  it("23:59:59 UTC on the last day of April is included", () => {
    const leads = [{ id: "k", appointmentDate: "2026-04-30T23:59:59.000Z" }];
    const result = filterAppointmentsInMonth(leads, 2026, 4);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("k");
  });

  it("23:59:59.999 UTC on the last day is included", () => {
    const leads = [{ id: "l", appointmentDate: "2026-04-30T23:59:59.999Z" }];
    const result = filterAppointmentsInMonth(leads, 2026, 4);
    expect(result).toHaveLength(1);
  });
});

// ─── Boundary: first second of next month (exclusive) ────────────────────────

describe("filterAppointmentsInMonth — first second of next month is excluded", () => {
  it("midnight UTC on May 1 is excluded when filtering April", () => {
    const leads = [{ id: "m", appointmentDate: "2026-05-01T00:00:00.000Z" }];
    const result = filterAppointmentsInMonth(leads, 2026, 4);
    expect(result).toHaveLength(0);
  });
});

// ─── Multiple leads, mixed results ───────────────────────────────────────────

describe("filterAppointmentsInMonth — multiple leads with mix of in-month and out-of-month", () => {
  const leads = [
    { id: "in-1",  appointmentDate: "2026-04-05T09:00:00.000Z" },  // April — in
    { id: "out-1", appointmentDate: "2026-03-31T23:59:59.999Z" },  // March — out
    { id: "in-2",  appointmentDate: "2026-04-30T23:59:59.999Z" },  // April — in
    { id: "out-2", appointmentDate: "2026-05-01T00:00:00.000Z" },  // May   — out
    { id: "null-1",appointmentDate: null },                        // null  — out
    { id: "in-3",  appointmentDate: "2026-04-01T00:00:00.000Z" },  // April — in
  ];

  it("returns exactly 3 leads", () => {
    const result = filterAppointmentsInMonth(leads, 2026, 4);
    expect(result).toHaveLength(3);
  });

  it("all returned leads have ids starting with 'in-'", () => {
    const result = filterAppointmentsInMonth(leads, 2026, 4);
    const ids = result.map((r) => r.id).sort();
    expect(ids).toEqual(["in-1", "in-2", "in-3"]);
  });

  it("no out-of-month or null leads appear in result", () => {
    const result = filterAppointmentsInMonth(leads, 2026, 4);
    const ids = result.map((r) => r.id);
    expect(ids).not.toContain("out-1");
    expect(ids).not.toContain("out-2");
    expect(ids).not.toContain("null-1");
  });
});

// ─── Different months / year-wrap correctness ─────────────────────────────────

describe("filterAppointmentsInMonth — month=12 wraps correctly to next year", () => {
  it("December 31 is included when filtering December", () => {
    const leads = [{ id: "dec", appointmentDate: "2026-12-31T23:59:59.999Z" }];
    const result = filterAppointmentsInMonth(leads, 2026, 12);
    expect(result).toHaveLength(1);
  });

  it("January 1 of next year is excluded when filtering December", () => {
    const leads = [{ id: "jan", appointmentDate: "2027-01-01T00:00:00.000Z" }];
    const result = filterAppointmentsInMonth(leads, 2026, 12);
    expect(result).toHaveLength(0);
  });
});

describe("filterAppointmentsInMonth — month=1 (January) boundary", () => {
  it("Jan 1 midnight UTC is included", () => {
    const leads = [{ id: "j1", appointmentDate: "2026-01-01T00:00:00.000Z" }];
    const result = filterAppointmentsInMonth(leads, 2026, 1);
    expect(result).toHaveLength(1);
  });

  it("Dec 31 of prior year is excluded when filtering January", () => {
    const leads = [{ id: "d31", appointmentDate: "2025-12-31T23:59:59.999Z" }];
    const result = filterAppointmentsInMonth(leads, 2026, 1);
    expect(result).toHaveLength(0);
  });
});
