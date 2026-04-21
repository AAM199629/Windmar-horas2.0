/**
 * Search result ranking — pure logic tests
 *
 * Ranking priority:
 *   1. Exact match (text === query)
 *   2. Starts-with (text.startsWith(query))
 *   3. Alphabetical (localeCompare)
 */

import { describe, it, expect } from "vitest";

// ─── Inline implementation ────────────────────────────────────────────────────

interface SearchResult {
  id: string;
  text: string;
  type: "deal" | "lead" | "user";
}

function rankSearchResults(results: SearchResult[], query: string): SearchResult[] {
  const q = query.toLowerCase();
  return [...results].sort((a, b) => {
    const aText = a.text.toLowerCase();
    const bText = b.text.toLowerCase();
    // Exact match first
    const aExact = aText === q ? 0 : 1;
    const bExact = bText === q ? 0 : 1;
    if (aExact !== bExact) return aExact - bExact;
    // Starts-with second
    const aStarts = aText.startsWith(q) ? 0 : 1;
    const bStarts = bText.startsWith(q) ? 0 : 1;
    if (aStarts !== bStarts) return aStarts - bStarts;
    // Alphabetical last
    return aText.localeCompare(bText);
  });
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeResult(id: string, text: string, type: SearchResult["type"] = "deal"): SearchResult {
  return { id, text, type };
}

// ─── Exact match ─────────────────────────────────────────────────────────────

describe("rankSearchResults — exact match", () => {
  it("exact match comes before a starts-with match", () => {
    const results = [
      makeResult("1", "garcia solar"),  // starts-with "garcia"
      makeResult("2", "garcia"),         // exact match
    ];
    const ranked = rankSearchResults(results, "garcia");
    expect(ranked[0].id).toBe("2");
    expect(ranked[1].id).toBe("1");
  });

  it("exact match comes before a contains-in-middle match", () => {
    const results = [
      makeResult("1", "mr garcia jr"),  // contains "garcia"
      makeResult("2", "garcia"),         // exact match
    ];
    const ranked = rankSearchResults(results, "garcia");
    expect(ranked[0].id).toBe("2");
  });

  it("exact match comes first even when it appears last in the input array", () => {
    const results = [
      makeResult("1", "garcia energy"),
      makeResult("2", "garcia homes"),
      makeResult("3", "garcia"),
    ];
    const ranked = rankSearchResults(results, "garcia");
    expect(ranked[0].id).toBe("3");
  });
});

// ─── Starts-with vs contains ──────────────────────────────────────────────────

describe("rankSearchResults — starts-with before contains-in-middle", () => {
  it("starts-with ranks above contains-in-middle", () => {
    const results = [
      makeResult("1", "mr garcia"),    // contains
      makeResult("2", "garcia solar"), // starts-with
    ];
    const ranked = rankSearchResults(results, "garcia");
    expect(ranked[0].id).toBe("2");
    expect(ranked[1].id).toBe("1");
  });

  it("multiple starts-with results all outrank a contains result", () => {
    const results = [
      makeResult("1", "big solar garcia"),  // contains
      makeResult("2", "garcia north"),       // starts-with
      makeResult("3", "garcia south"),       // starts-with
    ];
    const ranked = rankSearchResults(results, "garcia");
    expect(ranked[0].type).toBe("deal"); // first two are starts-with
    expect(ranked[2].id).toBe("1");      // contains is last
  });
});

// ─── Alphabetical tiebreaker ─────────────────────────────────────────────────

describe("rankSearchResults — alphabetical ordering for equal relevance", () => {
  it("two starts-with results are sorted alphabetically", () => {
    const results = [
      makeResult("1", "garcia solar"),
      makeResult("2", "garcia energy"),
    ];
    const ranked = rankSearchResults(results, "garcia");
    expect(ranked[0].id).toBe("2"); // "garcia energy" < "garcia solar"
    expect(ranked[1].id).toBe("1");
  });

  it("three contains results are sorted alphabetically", () => {
    const results = [
      makeResult("1", "mr garcia z"),
      makeResult("2", "mr garcia a"),
      makeResult("3", "mr garcia m"),
    ];
    const ranked = rankSearchResults(results, "garcia");
    expect(ranked[0].id).toBe("2");
    expect(ranked[1].id).toBe("3");
    expect(ranked[2].id).toBe("1");
  });
});

// ─── Edge cases ───────────────────────────────────────────────────────────────

describe("rankSearchResults — edge cases", () => {
  it("empty array returns empty array", () => {
    expect(rankSearchResults([], "garcia")).toEqual([]);
  });

  it("single result is returned as-is", () => {
    const results = [makeResult("1", "garcia", "user")];
    const ranked = rankSearchResults(results, "garcia");
    expect(ranked).toHaveLength(1);
    expect(ranked[0].id).toBe("1");
  });

  it("does not mutate the original array", () => {
    const results = [
      makeResult("1", "garcia solar"),
      makeResult("2", "garcia"),
    ];
    const original = [...results];
    rankSearchResults(results, "garcia");
    expect(results[0].id).toBe(original[0].id);
    expect(results[1].id).toBe(original[1].id);
  });
});

// ─── Case insensitivity ───────────────────────────────────────────────────────

describe("rankSearchResults — case insensitive matching", () => {
  it("GARCIA (uppercase) matches query 'garcia' and ranks as exact match", () => {
    const results = [
      makeResult("1", "garcia solar"),
      makeResult("2", "GARCIA"),
    ];
    const ranked = rankSearchResults(results, "garcia");
    expect(ranked[0].id).toBe("2");
  });

  it("mixed-case query 'Garcia' matches lowercase text correctly", () => {
    const results = [
      makeResult("1", "mr garcia"),
      makeResult("2", "garcia"),
    ];
    const ranked = rankSearchResults(results, "Garcia");
    expect(ranked[0].id).toBe("2");
  });

  it("uppercase query GARCIA is treated same as lowercase garcia", () => {
    const results = [
      makeResult("1", "garcia solar"),
      makeResult("2", "garcia"),
    ];
    const upperRanked = rankSearchResults(results, "GARCIA");
    const lowerRanked = rankSearchResults(results, "garcia");
    expect(upperRanked.map((r) => r.id)).toEqual(lowerRanked.map((r) => r.id));
  });
});

// ─── Mixed types ──────────────────────────────────────────────────────────────

describe("rankSearchResults — ranking independent of result type", () => {
  it("exact match wins regardless of type", () => {
    const results = [
      makeResult("1", "garcia solar", "deal"),
      makeResult("2", "garcia homes", "lead"),
      makeResult("3", "garcia",       "user"),
    ];
    const ranked = rankSearchResults(results, "garcia");
    expect(ranked[0].id).toBe("3");
    expect(ranked[0].type).toBe("user");
  });

  it("starts-with beats contains regardless of type ordering", () => {
    const results = [
      makeResult("1", "north garcia deal",  "deal"),
      makeResult("2", "garcia lead",        "lead"),
      makeResult("3", "west garcia user",   "user"),
    ];
    const ranked = rankSearchResults(results, "garcia");
    expect(ranked[0].id).toBe("2"); // starts-with, regardless of type
  });

  it("all three types present — ordering is purely by relevance", () => {
    const results: SearchResult[] = [
      { id: "u1", text: "mr garcia",     type: "user" },
      { id: "d1", text: "garcia deal",   type: "deal" },
      { id: "l1", text: "garcia",        type: "lead" },
    ];
    const ranked = rankSearchResults(results, "garcia");
    expect(ranked[0].id).toBe("l1");  // exact
    expect(ranked[1].id).toBe("d1");  // starts-with
    expect(ranked[2].id).toBe("u1");  // contains
  });
});
