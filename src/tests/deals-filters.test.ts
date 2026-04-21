/**
 * Deals filter — query param parsing and date range logic
 *
 * Tests the Zod QuerySchema from /api/sales/deals and the resolvePeriodRange
 * helper. Both are inlined here because they are not exported from route.ts.
 *
 * UTC correctness follows the same pattern proven in leaderboard-dates.test.ts:
 * always use Date.UTC() — never new Date(year, month-1, 1) — to prevent
 * local-timezone offsets from corrupting DB range queries.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { z } from "zod";

// ─── Schema (mirrors /api/sales/deals/route.ts exactly) ──────────────────────

const DEAL_STAGES = [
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
] as const;

const SORTABLE_COLUMNS = [
  "created_at",
  "updated_at",
  "closed_date",
  "install_date",
  "system_size_kw",
  "epc_value",
  "customer_name",
  "deal_code",
  "stage",
] as const;

const PERIOD_VALUES = [
  "this_month",
  "last_month",
  "3m",
  "6m",
  "ytd",
  "all_time",
] as const;

type PeriodValue = (typeof PERIOD_VALUES)[number];

const QuerySchema = z.object({
  page:         z.coerce.number().int().min(1).default(1),
  pageSize:     z.coerce.number().int().min(1).max(100).default(20),
  stage:        z.enum(DEAL_STAGES).optional(),
  search:       z.string().optional(),
  consultantId: z.string().uuid().optional(),
  municipio:    z.string().optional(),
  period:       z.enum(PERIOD_VALUES).default("all_time"),
  sort:         z.enum(SORTABLE_COLUMNS).default("created_at"),
  order:        z.enum(["asc", "desc"]).default("desc"),
});

// ─── Period → date range helper (mirrors route.ts exactly) ───────────────────

function resolvePeriodRange(period: PeriodValue): {
  startDate: Date;
  endDate: Date;
} | null {
  const now = new Date();

  switch (period) {
    case "this_month": {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      const end   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1);
      return { startDate: start, endDate: end };
    }
    case "last_month": {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
      const end   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) - 1);
      return { startDate: start, endDate: end };
    }
    case "3m": {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 1));
      const end   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1);
      return { startDate: start, endDate: end };
    }
    case "6m": {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
      const end   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1);
      return { startDate: start, endDate: end };
    }
    case "ytd": {
      const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
      return { startDate: start, endDate: now };
    }
    case "all_time":
    default:
      return null;
  }
}

// ─── Fixed test clock: 2026-04-15T12:00:00.000Z ──────────────────────────────

const FIXED_NOW = new Date("2026-04-15T12:00:00.000Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(FIXED_NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

// ─── Pagination ───────────────────────────────────────────────────────────────

describe("QuerySchema — pagination defaults", () => {
  it("page defaults to 1 when omitted", () => {
    const result = QuerySchema.parse({});
    expect(result.page).toBe(1);
  });

  it("pageSize defaults to 20 when omitted", () => {
    const result = QuerySchema.parse({});
    expect(result.pageSize).toBe(20);
  });

  it("accepts custom page=3 and pageSize=50", () => {
    const result = QuerySchema.parse({ page: "3", pageSize: "50" });
    expect(result.page).toBe(3);
    expect(result.pageSize).toBe(50);
  });

  it("rejects pageSize > 100 (max cap)", () => {
    const result = QuerySchema.safeParse({ pageSize: "101" });
    expect(result.success).toBe(false);
  });

  it("accepts pageSize=100 (boundary is inclusive)", () => {
    const result = QuerySchema.parse({ pageSize: "100" });
    expect(result.pageSize).toBe(100);
  });

  it("non-numeric page string fails gracefully (safeParse returns false)", () => {
    const result = QuerySchema.safeParse({ page: "abc" });
    expect(result.success).toBe(false);
  });
});

// ─── Stage filter ─────────────────────────────────────────────────────────────

describe("QuerySchema — stage filter", () => {
  it("valid stage 'signed' is accepted", () => {
    const result = QuerySchema.parse({ stage: "signed" });
    expect(result.stage).toBe("signed");
  });

  it("valid stage 'pto_approved' is accepted", () => {
    const result = QuerySchema.parse({ stage: "pto_approved" });
    expect(result.stage).toBe("pto_approved");
  });

  it("invalid stage value is rejected", () => {
    const result = QuerySchema.safeParse({ stage: "not_a_real_stage" });
    expect(result.success).toBe(false);
  });

  it("stage is optional — omitting it leaves stage undefined", () => {
    const result = QuerySchema.parse({});
    expect(result.stage).toBeUndefined();
  });
});

// ─── Period → date range (UTC correctness) ────────────────────────────────────

describe('resolvePeriodRange — "this_month" (UTC, fixed 2026-04-15)', () => {
  it("startDate is 2026-04-01T00:00:00.000Z", () => {
    const range = resolvePeriodRange("this_month");
    expect(range?.startDate.toISOString()).toBe("2026-04-01T00:00:00.000Z");
  });

  it("endDate is 2026-04-30T23:59:59.999Z", () => {
    const range = resolvePeriodRange("this_month");
    expect(range?.endDate.toISOString()).toBe("2026-04-30T23:59:59.999Z");
  });
});

describe('resolvePeriodRange — "last_month" (UTC, fixed 2026-04-15)', () => {
  it("startDate is 2026-03-01T00:00:00.000Z", () => {
    const range = resolvePeriodRange("last_month");
    expect(range?.startDate.toISOString()).toBe("2026-03-01T00:00:00.000Z");
  });

  it("endDate is 2026-03-31T23:59:59.999Z", () => {
    const range = resolvePeriodRange("last_month");
    expect(range?.endDate.toISOString()).toBe("2026-03-31T23:59:59.999Z");
  });
});

describe('resolvePeriodRange — "all_time"', () => {
  it("returns null (no date filter applied)", () => {
    expect(resolvePeriodRange("all_time")).toBeNull();
  });
});

describe('resolvePeriodRange — "all_time" is the schema default', () => {
  it("period defaults to 'all_time' when omitted", () => {
    const result = QuerySchema.parse({});
    expect(result.period).toBe("all_time");
  });
});

describe("resolvePeriodRange — UTC boundary correctness (no local-time offset)", () => {
  it("this_month startDate has UTC hour=0, minute=0, second=0", () => {
    const range = resolvePeriodRange("this_month");
    const d = range!.startDate;
    expect(d.getUTCDate()).toBe(1);
    expect(d.getUTCHours()).toBe(0);
    expect(d.getUTCMinutes()).toBe(0);
    expect(d.getUTCSeconds()).toBe(0);
    expect(d.getUTCMilliseconds()).toBe(0);
  });
});

// ─── Search filter ────────────────────────────────────────────────────────────

describe("QuerySchema — search param", () => {
  it("empty string is parsed as empty string (caller decides whether to filter)", () => {
    const result = QuerySchema.parse({ search: "" });
    expect(result.search).toBe("");
  });

  it("non-empty search string is preserved", () => {
    const result = QuerySchema.parse({ search: "  Juan García  " });
    expect(result.search).toBe("  Juan García  ");
  });

  it("search is optional — omitting it leaves search undefined", () => {
    const result = QuerySchema.parse({});
    expect(result.search).toBeUndefined();
  });
});

// ─── Sort / order ─────────────────────────────────────────────────────────────

describe("QuerySchema — sort and order", () => {
  it("defaults to sort='created_at' and order='desc'", () => {
    const result = QuerySchema.parse({});
    expect(result.sort).toBe("created_at");
    expect(result.order).toBe("desc");
  });

  it("valid sort column 'epc_value' is accepted", () => {
    const result = QuerySchema.parse({ sort: "epc_value" });
    expect(result.sort).toBe("epc_value");
  });

  it("invalid sort column is rejected (no silent default fallback in Zod enum)", () => {
    const result = QuerySchema.safeParse({ sort: "hacked_column" });
    expect(result.success).toBe(false);
  });

  it("order='asc' is accepted", () => {
    const result = QuerySchema.parse({ order: "asc" });
    expect(result.order).toBe("asc");
  });

  it("order must be 'asc' or 'desc' — other values are rejected", () => {
    const result = QuerySchema.safeParse({ order: "random" });
    expect(result.success).toBe(false);
  });
});
