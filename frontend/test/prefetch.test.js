import { describe, it, expect, vi, afterEach } from "vitest";
import {
  prefetchRoute,
  prefetchRoutes,
  registerRouteLoader,
  registerRouteLoaders,
  shouldPrefetch,
} from "../src/utils/prefetch";

describe("Predictive Route Prefetcher", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(navigator, "connection", {
      value: undefined,
      configurable: true,
    });
  });

  it("ignores invalid, empty, or undefined paths gracefully", () => {
    expect(prefetchRoute(null)).toBe(false);
    expect(prefetchRoute("")).toBe(false);
    expect(prefetchRoute(undefined)).toBe(false);
    expect(prefetchRoute(123)).toBe(false);
  });

  it("handles unregistered routes without throwing errors", () => {
    expect(prefetchRoute("/unknown-route")).toBe(false);
  });

  it("registers and triggers dynamic import for known routes cleanly", () => {
    const mockLoader = vi.fn().mockResolvedValue({});
    registerRouteLoader("/test-route", mockLoader);

    expect(prefetchRoute("/test-route")).toBe(true);
    // Subsequent calls are deduplicated
    expect(prefetchRoute("/test-route")).toBe(false);
    expect(prefetchRoute("/test-route?device=1#status")).toBe(false);

    registerRouteLoaders({
      "/batch-1": () => Promise.resolve({}),
      "/batch-2": () => Promise.resolve({}),
    });
    expect(prefetchRoute("/batch-1")).toBe(true);
  });

  it("respects Data Saver and 2G network hints", () => {
    const slowLoader = vi.fn().mockResolvedValue({});
    registerRouteLoader("/saver-route", slowLoader);

    Object.defineProperty(navigator, "connection", {
      value: { saveData: true, effectiveType: "4g" },
      configurable: true,
    });
    expect(shouldPrefetch()).toBe(false);
    expect(prefetchRoute("/saver-route")).toBe(false);

    Object.defineProperty(navigator, "connection", {
      value: { saveData: false, effectiveType: "2g" },
      configurable: true,
    });
    expect(shouldPrefetch()).toBe(false);
    expect(prefetchRoutes(["/saver-route"])).toBeUndefined();

    Object.defineProperty(navigator, "connection", {
      value: { saveData: false, effectiveType: "4g" },
      configurable: true,
    });
    expect(shouldPrefetch()).toBe(true);
    expect(prefetchRoute("/saver-route")).toBe(true);
  });

  it("prefetches multiple routes with prefetchRoutes()", () => {
    registerRouteLoaders({
      "/multi-a": () => Promise.resolve({}),
      "/multi-b": () => Promise.resolve({}),
    });
    expect(() => prefetchRoutes(["/multi-a", "/multi-b"])).not.toThrow();
    // Already queued so subsequent single call is deduplicated
    expect(prefetchRoute("/multi-a")).toBe(false);
  });
});
