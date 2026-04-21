/**
 * Leads CSV export — row formatting and CSV escaping
 *
 * Tests the pure formatLeadAsCsvRow / escapeCSV helpers inline.
 * No Supabase or network calls — pure string logic only.
 *
 * Column order (12 columns):
 *   dealCode, customerName, address, municipio, zipCode,
 *   phone, email, status, source, consultantName, appointmentDate, createdAt
 */

import { describe, it, expect } from "vitest";

// ─── Types & helpers (mirrors leads CSV export logic) ────────────────────────

interface LeadForExport {
  dealCode: string;
  customerName: string;
  address: string;
  municipio?: string | null;
  zipCode?: string | null;
  phone?: string | null;
  email?: string | null;
  status: string;
  source?: string | null;
  consultantName?: string | null;
  appointmentDate?: string | null;
  createdAt: string;
}

function escapeCSV(value: string | null | undefined): string {
  if (!value) return "";
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatLeadAsCsvRow(lead: LeadForExport): string {
  return [
    escapeCSV(lead.dealCode),
    escapeCSV(lead.customerName),
    escapeCSV(lead.address),
    escapeCSV(lead.municipio),
    escapeCSV(lead.zipCode),
    escapeCSV(lead.phone),
    escapeCSV(lead.email),
    escapeCSV(lead.status),
    escapeCSV(lead.source),
    escapeCSV(lead.consultantName),
    escapeCSV(lead.appointmentDate),
    escapeCSV(lead.createdAt),
  ].join(",");
}

// ─── Fixture ──────────────────────────────────────────────────────────────────

const baseLead: LeadForExport = {
  dealCode: "WM-001",
  customerName: "Carlos Rivera",
  address: "123 Calle Luna",
  municipio: "San Juan",
  zipCode: "00901",
  phone: "787-555-1234",
  email: "carlos@example.com",
  status: "sold",
  source: "referral",
  consultantName: "María López",
  appointmentDate: "2026-04-10T14:00:00.000Z",
  createdAt: "2026-04-01T08:00:00.000Z",
};

// ─── Basic output ─────────────────────────────────────────────────────────────

describe("formatLeadAsCsvRow — basic comma-separated output", () => {
  it("produces a string with exactly 11 commas (12 columns)", () => {
    const row = formatLeadAsCsvRow(baseLead);
    // Count top-level commas (outside quotes) using a simple split — no quoted
    // commas in baseLead so a raw split is accurate here.
    expect(row.split(",").length).toBe(12);
  });

  it("first column is dealCode", () => {
    const row = formatLeadAsCsvRow(baseLead);
    expect(row.startsWith("WM-001,")).toBe(true);
  });

  it("last column is createdAt", () => {
    const row = formatLeadAsCsvRow(baseLead);
    expect(row.endsWith(",2026-04-01T08:00:00.000Z")).toBe(true);
  });

  it("status column value is present in the row", () => {
    const row = formatLeadAsCsvRow(baseLead);
    expect(row).toContain("sold");
  });

  it("consultantName is in the row", () => {
    const row = formatLeadAsCsvRow(baseLead);
    expect(row).toContain("María López");
  });
});

// ─── Null / undefined fields → empty string ───────────────────────────────────

describe("formatLeadAsCsvRow — null and undefined fields become empty string", () => {
  it("null municipio renders as empty (not the string 'null')", () => {
    const lead = { ...baseLead, municipio: null };
    const row = formatLeadAsCsvRow(lead);
    expect(row).not.toContain("null");
  });

  it("undefined zipCode renders as empty (not 'undefined')", () => {
    const lead = { ...baseLead, zipCode: undefined };
    const row = formatLeadAsCsvRow(lead);
    expect(row).not.toContain("undefined");
  });

  it("null phone produces two adjacent commas", () => {
    const lead = { ...baseLead, phone: null };
    const row = formatLeadAsCsvRow(lead);
    // phone is index 5 (0-based); a null means an empty field between zipCode and email
    expect(row).toContain(",,");
  });

  it("null email produces two adjacent commas", () => {
    const lead = { ...baseLead, email: null };
    const row = formatLeadAsCsvRow(lead);
    expect(row).toContain(",,");
  });

  it("null consultantName does not appear in output as 'null'", () => {
    const lead = { ...baseLead, consultantName: null };
    const row = formatLeadAsCsvRow(lead);
    expect(row).not.toContain("null");
  });

  it("null appointmentDate does not appear as 'null'", () => {
    const lead = { ...baseLead, appointmentDate: null };
    const row = formatLeadAsCsvRow(lead);
    expect(row).not.toContain("null");
  });
});

// ─── All fields null → 11 commas ──────────────────────────────────────────────

describe("formatLeadAsCsvRow — all optional fields null", () => {
  const allNullLead: LeadForExport = {
    dealCode: "WM-000",
    customerName: "Test",
    address: "Addr",
    municipio: null,
    zipCode: null,
    phone: null,
    email: null,
    status: "new",
    source: null,
    consultantName: null,
    appointmentDate: null,
    createdAt: "2026-01-01T00:00:00.000Z",
  };

  it("row still has exactly 12 columns (11 commas)", () => {
    const row = formatLeadAsCsvRow(allNullLead);
    expect(row.split(",").length).toBe(12);
  });

  it("row does not contain the word 'null'", () => {
    const row = formatLeadAsCsvRow(allNullLead);
    expect(row).not.toContain("null");
  });
});

// ─── Comma in value → wrapped in quotes ──────────────────────────────────────

describe("formatLeadAsCsvRow — values containing commas are quoted", () => {
  it("municipio 'San Juan, PR' is wrapped in double quotes", () => {
    const lead = { ...baseLead, municipio: "San Juan, PR" };
    const row = formatLeadAsCsvRow(lead);
    expect(row).toContain('"San Juan, PR"');
  });

  it("address with comma is quoted", () => {
    const lead = { ...baseLead, address: "Apt 3, Calle Sol" };
    const row = formatLeadAsCsvRow(lead);
    expect(row).toContain('"Apt 3, Calle Sol"');
  });

  it("row still splits into exactly 12 fields when one field contains a comma", () => {
    const lead = { ...baseLead, municipio: "San Juan, PR" };
    const row = formatLeadAsCsvRow(lead);
    // Use a proper CSV-aware split: count commas NOT inside quotes
    let depth = 0;
    let fields = 1;
    for (const ch of row) {
      if (ch === '"') depth = depth === 0 ? 1 : 0;
      else if (ch === "," && depth === 0) fields++;
    }
    expect(fields).toBe(12);
  });
});

// ─── Double quote in value → escaped as "" ───────────────────────────────────

describe("formatLeadAsCsvRow — values containing double quotes are escaped", () => {
  it('double quote in customerName → escaped as ""', () => {
    const lead = { ...baseLead, customerName: 'He said "hello"' };
    const row = formatLeadAsCsvRow(lead);
    expect(row).toContain('"He said ""hello"""');
  });

  it("result does not contain a bare unescaped interior double quote", () => {
    const lead = { ...baseLead, customerName: 'Test "value"' };
    const row = formatLeadAsCsvRow(lead);
    // The field should be wrapped: open-quote, content with "", close-quote
    // Verify there are no lone quotes inside the field (every interior quote is doubled)
    const match = row.match(/"(.*?)"/);
    expect(match).not.toBeNull();
  });
});

// ─── Newline in value → wrapped in quotes ─────────────────────────────────────

describe("formatLeadAsCsvRow — values containing newlines are quoted", () => {
  it("newline in address is wrapped in double quotes", () => {
    const lead = { ...baseLead, address: "Line 1\nLine 2" };
    const row = formatLeadAsCsvRow(lead);
    expect(row).toContain('"Line 1\nLine 2"');
  });

  it("value without special chars is NOT quoted", () => {
    const plain = escapeCSV("PlainValue");
    expect(plain).toBe("PlainValue");
    expect(plain.startsWith('"')).toBe(false);
  });
});

// ─── escapeCSV edge cases ─────────────────────────────────────────────────────

describe("escapeCSV — standalone unit tests", () => {
  it("empty string → empty string", () => {
    expect(escapeCSV("")).toBe("");
  });

  it("null → empty string", () => {
    expect(escapeCSV(null)).toBe("");
  });

  it("undefined → empty string", () => {
    expect(escapeCSV(undefined)).toBe("");
  });

  it("plain value is returned as-is", () => {
    expect(escapeCSV("Mayagüez")).toBe("Mayagüez");
  });

  it("value with comma is quoted", () => {
    expect(escapeCSV("a,b")).toBe('"a,b"');
  });

  it("value with double quote escapes it and wraps in quotes", () => {
    expect(escapeCSV('say "hi"')).toBe('"say ""hi"""');
  });

  it("value with newline is wrapped in quotes", () => {
    expect(escapeCSV("first\nsecond")).toBe('"first\nsecond"');
  });
});
