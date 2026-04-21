/**
 * Checklist progress calculation — pure logic tests
 *
 * computeProgress takes an array of booleans and returns:
 *   { completed: number, total: number, percentage: number }
 *
 * percentage = Math.round((completed / total) * 100), or 0 when total is 0.
 */

import { describe, it, expect } from "vitest";

// ─── Inline implementation ────────────────────────────────────────────────────

function computeProgress(items: boolean[]): {
  completed: number;
  total: number;
  percentage: number;
} {
  const completed = items.filter(Boolean).length;
  const total = items.length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, percentage };
}

// ─── Basic shape ──────────────────────────────────────────────────────────────

describe("computeProgress — return shape", () => {
  it("returns an object with completed, total, and percentage keys", () => {
    const result = computeProgress([true, false]);
    expect(result).toHaveProperty("completed");
    expect(result).toHaveProperty("total");
    expect(result).toHaveProperty("percentage");
  });
});

// ─── Edge cases ───────────────────────────────────────────────────────────────

describe("computeProgress — edge cases", () => {
  it("empty array → { completed: 0, total: 0, percentage: 0 }", () => {
    expect(computeProgress([])).toEqual({ completed: 0, total: 0, percentage: 0 });
  });

  it("single true → { completed: 1, total: 1, percentage: 100 }", () => {
    expect(computeProgress([true])).toEqual({ completed: 1, total: 1, percentage: 100 });
  });

  it("single false → { completed: 0, total: 1, percentage: 0 }", () => {
    expect(computeProgress([false])).toEqual({ completed: 0, total: 1, percentage: 0 });
  });
});

// ─── All-false and all-true ───────────────────────────────────────────────────

describe("computeProgress — uniform arrays", () => {
  it("all false (5 items) → { completed: 0, total: 5, percentage: 0 }", () => {
    expect(computeProgress([false, false, false, false, false])).toEqual({
      completed: 0,
      total: 5,
      percentage: 0,
    });
  });

  it("all true (5 items) → { completed: 5, total: 5, percentage: 100 }", () => {
    expect(computeProgress([true, true, true, true, true])).toEqual({
      completed: 5,
      total: 5,
      percentage: 100,
    });
  });
});

// ─── Partial completion ───────────────────────────────────────────────────────

describe("computeProgress — partial completion", () => {
  it("half true (4/8) → percentage: 50", () => {
    const result = computeProgress([true, true, true, true, false, false, false, false]);
    expect(result.completed).toBe(4);
    expect(result.total).toBe(8);
    expect(result.percentage).toBe(50);
  });

  it("1/3 true → percentage: 33  (Math.round of 33.33…)", () => {
    const result = computeProgress([true, false, false]);
    expect(result.completed).toBe(1);
    expect(result.total).toBe(3);
    expect(result.percentage).toBe(33);
  });

  it("2/3 true → percentage: 67  (Math.round of 66.66…)", () => {
    const result = computeProgress([true, true, false]);
    expect(result.completed).toBe(2);
    expect(result.total).toBe(3);
    expect(result.percentage).toBe(67);
  });

  it("3/4 true → percentage: 75", () => {
    const result = computeProgress([true, true, true, false]);
    expect(result.completed).toBe(3);
    expect(result.total).toBe(4);
    expect(result.percentage).toBe(75);
  });

  it("1/4 true → percentage: 25", () => {
    const result = computeProgress([true, false, false, false]);
    expect(result.completed).toBe(1);
    expect(result.total).toBe(4);
    expect(result.percentage).toBe(25);
  });
});

// ─── Correctness of completed count ──────────────────────────────────────────

describe("computeProgress — completed count accuracy", () => {
  it("counts only true values, ignores false", () => {
    const result = computeProgress([false, true, false, true, false, true]);
    expect(result.completed).toBe(3);
    expect(result.total).toBe(6);
  });

  it("order of booleans does not affect completed count", () => {
    const a = computeProgress([true, false, true]);
    const b = computeProgress([false, true, true]);
    expect(a.completed).toBe(b.completed);
    expect(a.total).toBe(b.total);
    expect(a.percentage).toBe(b.percentage);
  });
});

// ─── Rounding behaviour ───────────────────────────────────────────────────────

describe("computeProgress — percentage rounding", () => {
  it("1/6 → percentage: 17  (Math.round of 16.66…)", () => {
    expect(computeProgress([true, false, false, false, false, false]).percentage).toBe(17);
  });

  it("5/6 → percentage: 83  (Math.round of 83.33…)", () => {
    expect(computeProgress([true, true, true, true, true, false]).percentage).toBe(83);
  });

  it("1/7 → percentage: 14  (Math.round of 14.28…)", () => {
    expect(computeProgress([true, false, false, false, false, false, false]).percentage).toBe(14);
  });
});
