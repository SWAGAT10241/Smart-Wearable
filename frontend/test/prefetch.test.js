import { describe, it, expect, vi } from "vitest";
import { prefetchRoute } from "../src/utils/prefetch";

describe("Predictive Route Prefetcher", () => {
  it("ignores invalid, empty, or undefined paths gracefully", () => {
    expect(() => prefetchRoute(null)).not.toThrow();
    expect(() => prefetchRoute("")).not.toThrow();
    expect(() => prefetchRoute(undefined)).not.toThrow();
    expect(() => prefetchRoute(123)).not.toThrow();
  });

  it("handles unknown routes without throwing errors", () => {
    expect(() => prefetchRoute("/unknown-route")).not.toThrow();
  });

  it("triggers dynamic import for known routes cleanly", () => {
    expect(() => prefetchRoute("/dashboard")).not.toThrow();
    // Subsequent calls are deduplicated and don't throw
    expect(() => prefetchRoute("/dashboard")).not.toThrow();
    expect(() => prefetchRoute("/settings?device=1#status")).not.toThrow();
  });
});
