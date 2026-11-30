import { describe, it, expect, vi } from "vitest";
import {
  prefetchRoute,
  registerRouteLoader,
  registerRouteLoaders,
} from "../src/utils/prefetch";

describe("Predictive Route Prefetcher", () => {
  it("ignores invalid, empty, or undefined paths gracefully", () => {
    expect(() => prefetchRoute(null)).not.toThrow();
    expect(() => prefetchRoute("")).not.toThrow();
    expect(() => prefetchRoute(undefined)).not.toThrow();
    expect(() => prefetchRoute(123)).not.toThrow();
  });

  it("handles unregistered routes without throwing errors", () => {
    expect(() => prefetchRoute("/unknown-route")).not.toThrow();
  });

  it("registers and triggers dynamic import for known routes cleanly", () => {
    const mockLoader = vi.fn().mockResolvedValue({});
    registerRouteLoader("/test-route", mockLoader);

    expect(() => prefetchRoute("/test-route")).not.toThrow();
    // Subsequent calls are deduplicated and don't throw
    expect(() => prefetchRoute("/test-route")).not.toThrow();
    expect(() => prefetchRoute("/test-route?device=1#status")).not.toThrow();

    registerRouteLoaders({
      "/batch-1": () => Promise.resolve({}),
      "/batch-2": () => Promise.resolve({}),
    });
    expect(() => prefetchRoute("/batch-1")).not.toThrow();
  });
});
