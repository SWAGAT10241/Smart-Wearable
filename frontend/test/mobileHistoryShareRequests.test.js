import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useHistoryShareRequests } from "../../mobile/src/hooks/useHistoryShareRequests";
import {
  recordTelemetrySample,
  getWindowSlice,
} from "../../mobile/src/lib/localTelemetryBuffer";
import { historyRequestsApi } from "../../mobile/src/lib/apiClient";

vi.mock("../../mobile/src/lib/apiClient", () => ({
  historyRequestsApi: {
    pending: vi.fn(),
    respond: vi.fn(),
  },
}));

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("discards a stale loadPending result started before respond succeeds", async () => {
  const req1 = {
    requestId: "req-1",
    deviceId: "TG-100",
    windowStart: "2026-11-28T00:00:00.000Z",
    windowEnd: "2026-11-30T00:00:00.000Z",
  };
  const req2 = {
    requestId: "req-2",
    deviceId: "TG-100",
    windowStart: "2026-11-29T00:00:00.000Z",
    windowEnd: "2026-11-30T00:00:00.000Z",
  };

  historyRequestsApi.pending.mockResolvedValueOnce([req1, req2]);
  const { result } = renderHook(() => useHistoryShareRequests());

  await act(async () => {
    await result.current.loadPending();
  });
  expect(result.current.pendingRequests).toHaveLength(2);

  // Start a slow refresh BEFORE respond finishes
  const staleLoad = deferred();
  historyRequestsApi.pending.mockReturnValueOnce(staleLoad.promise);
  let loadPromise;
  act(() => {
    loadPromise = result.current.loadPending();
  });

  historyRequestsApi.respond.mockResolvedValueOnce({
    requestId: "req-1",
    status: "rejected",
  });
  await act(async () => {
    await result.current.respond(req1, "reject");
  });
  expect(result.current.pendingRequests.map((r) => r.requestId)).toEqual(["req-2"]);

  // Stale load resolves with [req1, req2], must NOT restore req-1
  await act(async () => {
    staleLoad.resolve([req1, req2]);
    await loadPromise;
  });
  expect(result.current.pendingRequests.map((r) => r.requestId)).toEqual(["req-2"]);
});

it("records local 7-day samples and sends bounded window slice on approval", async () => {
  const nowMs = Date.now();
  const inWindowTs = new Date(nowMs - 2 * 24 * 60 * 60 * 1000).toISOString();
  const outOfWindowTs = new Date(nowMs - 5 * 24 * 60 * 60 * 1000).toISOString();
  const windowStart = new Date(nowMs - 3 * 24 * 60 * 60 * 1000).toISOString();
  const windowEnd = new Date(nowMs - 1 * 24 * 60 * 60 * 1000).toISOString();

  recordTelemetrySample(
    "TG-200",
    "vitals",
    { heartRate: 76, spo2: 98, timestamp: inWindowTs },
    nowMs,
  );
  recordTelemetrySample(
    "TG-200",
    "vitals",
    { heartRate: 62, spo2: 99, timestamp: outOfWindowTs },
    nowMs,
  );

  const slice = getWindowSlice("TG-200", windowStart, windowEnd);
  expect(slice.vitals).toHaveLength(1);
  expect(slice.vitals[0].heartRate).toBe(76);

  const req = {
    requestId: "req-approve",
    deviceId: "TG-200",
    windowStart,
    windowEnd,
  };
  historyRequestsApi.pending.mockResolvedValueOnce([req]);
  historyRequestsApi.respond.mockResolvedValueOnce({
    requestId: "req-approve",
    status: "fulfilled",
  });

  const { result } = renderHook(() => useHistoryShareRequests());
  await act(async () => {
    await result.current.loadPending();
  });
  await act(async () => {
    await result.current.respond(req, "approve");
  });

  expect(historyRequestsApi.respond).toHaveBeenCalledWith(
    "req-approve",
    "approve",
    expect.objectContaining({
      vitals: [expect.objectContaining({ heartRate: 76, spo2: 98 })],
    }),
  );
  expect(result.current.pendingRequests).toHaveLength(0);
});
