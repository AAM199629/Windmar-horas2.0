import { describe, it, expect } from "vitest";

// ---------------------------------------------------------------------------
// Inline helpers
// ---------------------------------------------------------------------------

type QuoteStatus = "draft" | "sent" | "accepted" | "rejected";

function formatQuoteStatus(status: QuoteStatus): string {
  const labels: Record<QuoteStatus, string> = {
    draft: "Draft",
    sent: "Sent",
    accepted: "Accepted",
    rejected: "Rejected",
  };
  return labels[status];
}

function quoteStatusColor(status: QuoteStatus): string {
  const colors: Record<QuoteStatus, string> = {
    draft: "gray",
    sent: "blue",
    accepted: "green",
    rejected: "red",
  };
  return colors[status];
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("formatQuoteStatus — labels", () => {
  it('formatQuoteStatus("draft") → "Draft"', () => {
    expect(formatQuoteStatus("draft")).toBe("Draft");
  });

  it('formatQuoteStatus("sent") → "Sent"', () => {
    expect(formatQuoteStatus("sent")).toBe("Sent");
  });

  it('formatQuoteStatus("accepted") → "Accepted"', () => {
    expect(formatQuoteStatus("accepted")).toBe("Accepted");
  });

  it('formatQuoteStatus("rejected") → "Rejected"', () => {
    expect(formatQuoteStatus("rejected")).toBe("Rejected");
  });

  it("all 4 statuses have correct labels", () => {
    const expected: Record<QuoteStatus, string> = {
      draft: "Draft",
      sent: "Sent",
      accepted: "Accepted",
      rejected: "Rejected",
    };
    const statuses: QuoteStatus[] = ["draft", "sent", "accepted", "rejected"];
    for (const status of statuses) {
      expect(formatQuoteStatus(status)).toBe(expected[status]);
    }
  });
});

describe("quoteStatusColor — colors", () => {
  it('quoteStatusColor("draft") → "gray"', () => {
    expect(quoteStatusColor("draft")).toBe("gray");
  });

  it('quoteStatusColor("sent") → "blue"', () => {
    expect(quoteStatusColor("sent")).toBe("blue");
  });

  it('quoteStatusColor("accepted") → "green"', () => {
    expect(quoteStatusColor("accepted")).toBe("green");
  });

  it('quoteStatusColor("rejected") → "red"', () => {
    expect(quoteStatusColor("rejected")).toBe("red");
  });

  it("all 4 statuses have correct colors", () => {
    const expected: Record<QuoteStatus, string> = {
      draft: "gray",
      sent: "blue",
      accepted: "green",
      rejected: "red",
    };
    const statuses: QuoteStatus[] = ["draft", "sent", "accepted", "rejected"];
    for (const status of statuses) {
      expect(quoteStatusColor(status)).toBe(expected[status]);
    }
  });
});
