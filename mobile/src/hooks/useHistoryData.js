import { useEffect, useState, useCallback, useRef } from "react";
import { vitalsApi, environmentApi } from "../lib/apiClient";
import { useDevices } from "../context/DeviceContext";
import { mergeLocalAndCloudSeries } from "../lib/telemetrySampleCodec";

/**
 * Custom hook managing historical telemetry data fetching and caching for Mobile.
 * Prioritizes local encrypted SQLite history when `options.loadLocal` is supplied.
 *
 * @param {number} [hours=24] - Historical window in hours (up to 168 / 7 days)
 * @param {object} [options]
 * @param {Function} [options.loadLocal] - Optional async (deviceId, hours) => { vitals, environment }
 * @returns {object} { vitals, environment, loading, error, refresh }
 */
export function useHistoryData(hours = 24, options = {}) {
  const { selectedDeviceId } = useDevices();
  const { loadLocal } = options;
  const [vitals, setVitals] = useState([]);
  const [environment, setEnvironment] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const requestSequence = useRef(0);
  const loadLocalRef = useRef(loadLocal);
  loadLocalRef.current = loadLocal;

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

      let localData = { vitals: [], environment: [] };
      if (typeof loadLocalRef.current === "function") {
        try {
          const loaded = await loadLocalRef.current(selectedDeviceId, hours);
          if (loaded && typeof loaded === "object") {
            localData = {
              vitals: Array.isArray(loaded.vitals) ? loaded.vitals : [],
              environment: Array.isArray(loaded.environment)
                ? loaded.environment
                : [],
            };
          }
        } catch {
          // Local encrypted store may be uninitialized on unsupported builds
        }
      }

      if (requestId !== requestSequence.current) return;

      const [vitalsResponse, environmentResponse] = await Promise.all([
        vitalsApi.history(selectedDeviceId, hours),
        environmentApi.history(selectedDeviceId, hours),
      ]);

      if (requestId !== requestSequence.current) return;

      const cloudVitals = Array.isArray(vitalsResponse)
        ? vitalsResponse
        : vitalsResponse?.vitals || vitalsResponse?.data || [];
      const cloudEnvironment = Array.isArray(environmentResponse)
        ? environmentResponse
        : environmentResponse?.environment || environmentResponse?.data || [];

      setVitals(mergeLocalAndCloudSeries(localData.vitals, cloudVitals));
      setEnvironment(
        mergeLocalAndCloudSeries(localData.environment, cloudEnvironment),
      );
    } catch (err) {
      if (requestId !== requestSequence.current) return;
      if (typeof __DEV__ !== "undefined" && __DEV__) {
        console.warn("History fetch error:", err?.message || "unknown");
      }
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
