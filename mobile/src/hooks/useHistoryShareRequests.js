import { useState, useCallback } from "react";
import { historyRequestsApi } from "../lib/apiClient";
import { getWindowSlice } from "../lib/localTelemetryBuffer";

/**
 * Hook for mobile wearable owners to inspect and approve/reject
 * multi-day telemetry share requests from their local 7-day buffer.
 */
export function useHistoryShareRequests() {
  const [pendingRequests, setPendingRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [respondingId, setRespondingId] = useState(null);
  const [error, setError] = useState(null);

  const loadPending = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await historyRequestsApi.pending();
      setPendingRequests(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err?.message || "Failed to load history requests");
    } finally {
      setLoading(false);
    }
  }, []);

  const respond = useCallback(async (request, decision) => {
    if (!request?.requestId) return null;
    setRespondingId(request.requestId);
    setError(null);

    try {
      const payload =
        decision === "approve"
          ? getWindowSlice(
              request.deviceId,
              request.windowStart,
              request.windowEnd,
            )
          : null;

      const updated = await historyRequestsApi.respond(
        request.requestId,
        decision,
        payload,
      );

      setPendingRequests((prev) =>
        prev.filter((item) => item.requestId !== request.requestId),
      );
      return updated;
    } catch (err) {
      setError(err?.message || "Failed to respond to history request");
      return null;
    } finally {
      setRespondingId(null);
    }
  }, []);

  return {
    pendingRequests,
    loading,
    respondingId,
    error,
    loadPending,
    respond,
  };
}

export default useHistoryShareRequests;
