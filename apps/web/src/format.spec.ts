import { describe, expect, it } from "vitest";
import { formatDate, formatNumber, formatPercent } from "./format";

describe("format helpers", () => {
  it("formats empty and numeric metric values", () => {
    expect(formatNumber()).toBe("--");
    expect(formatNumber(1234)).toBe("1,234");
    expect(formatPercent(12.345)).toBe("12.35%");
  });

  it("can omit time from dates", () => {
    expect(formatDate("2026-01-02T12:34:00+08:00", false)).not.toMatch(/:/);
  });
});
