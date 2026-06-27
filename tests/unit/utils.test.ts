import { describe, it, expect } from "vitest";
import { formatCurrency, clamp, toNumber, startOfMonthUTC } from "@/lib/utils";

describe("formatCurrency", () => {
  it("formats USD", () => {
    expect(formatCurrency(1234.5, "USD")).toBe("$1,234.50");
  });
});

describe("clamp", () => {
  it("clamps values", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
  });
});

describe("toNumber", () => {
  it("handles various inputs", () => {
    expect(toNumber(42)).toBe(42);
    expect(toNumber("3.14")).toBeCloseTo(3.14);
    expect(toNumber(null)).toBe(0);
  });
});

describe("startOfMonthUTC", () => {
  it("returns first day of month in UTC", () => {
    const d = startOfMonthUTC(new Date("2026-06-15T12:00:00Z"));
    expect(d.getUTCDate()).toBe(1);
    expect(d.getUTCMonth()).toBe(5);
  });
});
