import { useEffect, useState, useCallback, useRef } from "react";
import { vitalsApi, environmentApi } from "../lib/apiClient";
import { useDevices } from "../context/DeviceContext";
import { getWindowSlice } from "../lib/localTelemetryBuffer";

function mergeTelemetrySeries(cloudList, localList) {
  if (!Array.isArray(localList) || localList.length === 0) {
    return cloudList;
  }
  const seenTimestamps = new Set(
    cloudList
      .map((item) => item?.timestamp)
      .filter(Boolean)
      .map((ts) => new Date(ts).toISOString()),
  );
  const additions = localList.filter((item) => {
    if (!item?.timestamp) return false;
    const key = new Date(item.timestamp).toISOString();
    if (seenTimestamps.has(key)) return false;
    seenTimestamps.add(key);
    return true;
  });
  return additions.length > 0 ? [...cloudList, ...additions] : cloudList;
}

/**
 * Custom hook managing historical telemetry data fetching and caching for Mobile.
 *
 * @param {number} [hours=24] - Historical window in hours
 * @returns {object} { vitals, environment, loading, error, refresh }
 */
export function useHistoryData(hours = 24) {
  const { selectedDeviceId } = useDevices();
  const [vitals, setVitals] = useState([]);
  const [environment, setEnvironment] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const requestSequence = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestSequence.current;
    if (!selectedDeviceId) {
      setVitals([]);
      setEnvironment([]);
      setError(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [vitalsResponse, environmentResponse] = await Promise.all([
        vitalsApi.history(selectedDeviceId, hours),
        environmentApi.history(selectedDeviceId, hours),
      ]);

      if (requestId !== requestSequence.current) return;

      const cloudVitals = Array.isArray(vitalsResponse)
        ? vitalsResponse
        : vitalsResponse?.vitals || vitalsResponse?.data || [];
      const cloudEnv = Array.isArray(environmentResponse)
        ? environmentResponse
        : environmentResponse?.environment || environmentResponse?.data || [];

      const untilMs = Date.now();
      const sinceMs = untilMs - hours * 60 * 60 * 1000;
      const localSlice = getWindowSlice(selectedDeviceId, sinceMs, untilMs);

      setVitals(mergeTelemetrySeries(cloudVitals, localSlice.vitals));
      setEnvironment(mergeTelemetrySeries(cloudEnv, localSlice.environment));
    } catch (err) {
      if (requestId !== requestSequence.current) return;
      console.log("History fetch error:", err);
      setError(err?.message || "Failed to load telemetry history");
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [selectedDeviceId, hours]);

  useEffect(() => {
    load();
    return () => {
      requestSequence.current += 1;
    };
  }, [load]);

  return {
    vitals,
    environment,
    loading,
    error,
    refresh: load,
  };
}

export default useHistoryData;

