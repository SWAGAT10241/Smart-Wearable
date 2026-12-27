import { describe, expect, it } from "vitest";
import {
  formatDuration,
  formatLocaleCurrency,
  formatLocaleDate,
  formatReadingValue,
} from "../src/utils/formatters";

describe("formatters locale helpers", () => {
  it("formats dates by locale and falls back cleanly on invalid input", () => {
    const iso = "2026-12-27T10:30:00.000Z";
    const usDate = formatLocaleDate(iso, {
      locale: "en-US",
      formatOptions: { dateStyle: "medium", timeZone: "UTC" },
    });
    const inDate = formatLocaleDate(iso, {
      locale: "en-IN",
      formatOptions: { dateStyle: "medium", timeZone: "UTC" },
    });

    expect(usDate).toContain("Dec");
    expect(usDate).toContain("2026");
    expect(inDate).toContain("27");
    expect(inDate).toContain("2026");
    expect(formatLocaleDate("not-a-date")).toBe("--");
    expect(formatLocaleDate(null)).toBe("--");
  });

  it("formats currency by locale and guards invalid amounts", () => {
    expect(formatLocaleCurrency(1250.5, "USD", "en-US")).toBe("$1,250.50");
    expect(formatLocaleCurrency(125000, "INR", "en-IN")).toContain("1,25,000");
    expect(formatLocaleCurrency("bad", "USD", "en-US")).toBe("--");
    expect(formatLocaleCurrency(null, "INR", "en-IN")).toBe("--");
  });

  it("keeps existing duration and reading formatters intact", () => {
    expect(formatDuration(3661000)).toBe("01:01:01");
    expect(formatReadingValue(98.45, 1)).toBe("98.5");
  });
});
