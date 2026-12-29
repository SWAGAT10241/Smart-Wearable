import { describe, expect, test, vi, afterEach } from "vitest";
import { request } from "../src/lib/apiClient";

describe("apiClient resilience", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test("silently retries transient 503 responses on idempotent GET requests", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "DB reconnecting" }), { status: 503 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: "ok" }), { status: 200 }),
      );

    globalThis.fetch = fetchMock;

    const result = await request("/health", {
      method: "GET",
      retryDelaysMs: [1, 1],
    });

    expect(result).toEqual({ status: "ok" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("masks raw 500 messages while capturing x-request-id for diagnostics", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: "Mongoose internal ECONNREFUSED 10.0.1.5",
          code: "INTERNAL_ERROR",
        }),
        {
          status: 500,
          headers: { "x-request-id": "req-prod-9988" },
        },
      ),
    );

    await expect(
      request("/emergency/sessions", { method: "POST", body: {} }),
    ).rejects.toMatchObject({
      message: "Service is temporarily busy. Please try again in a moment.",
      status: 500,
      code: "INTERNAL_ERROR",
      details: { requestId: "req-prod-9988" },
    });
  });

  test("deduplicates concurrent identical in-flight GET requests", async () => {
    let resolveFetch;
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
    );
    globalThis.fetch = fetchMock;

    const p1 = request("/health", { method: "GET" });
    const p2 = request("/health", { method: "GET" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    resolveFetch(
      new Response(JSON.stringify({ status: "ok" }), { status: 200 }),
    );

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toEqual({ status: "ok" });
    expect(r2).toEqual({ status: "ok" });
  });

  test("aborts in-flight request cleanly with REQUEST_CANCELLED when caller AbortSignal fires", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn().mockImplementation((_url, options) => {
      return new Promise((_resolve, reject) => {
        options.signal?.addEventListener("abort", () => {
          reject(Object.assign(new Error("Aborted"), { name: "AbortError" }));
        });
      });
    });
    globalThis.fetch = fetchMock;

    const pending = request("/vitals/history?deviceId=TG-01", {
      method: "GET",
      signal: controller.signal,
      retryDelaysMs: [100, 200],
    });

    controller.abort();

    await expect(pending).rejects.toMatchObject({
      code: "REQUEST_CANCELLED",
      status: 0,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
