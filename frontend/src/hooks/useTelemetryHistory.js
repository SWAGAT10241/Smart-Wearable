import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  vitalsApi,
  environmentApi,
  locationApi,
  fallsApi,
} from "../lib/apiClient";

export const HISTORY_RANGES = [
  { label: "1h", hours: 1 },
  { label: "6h", hours: 6 },
  { label: "24h", hours: 24 },
  { label: "3d", hours: 72 },
  { label: "7d", hours: 168 },
];

function isValidCoord(value) {
  return value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
}

function extractNumericSeries(items, key) {
  return items
    .map((item) => item?.[key])
    .filter((value) => value !== null && value !== undefined && value !== "")
    .map(Number)
    .filter(Number.isFinite);
}

/**
 * Custom hook to manage historical telemetry loading, range selection,
 * sparkline points derivation, and trail vector calculation.
 *
 * @param {string|null} deviceId - Selected device ID
 * @param {number} [initialRange=24] - Initial range in hours
 */
export function useTelemetryHistory(deviceId, initialRange = 24) {
  const [range, setRange] = useState(initialRange);
  const [customWindow, setCustomWindow] = useState(null); // { from, to } ISO strings
  const [activeSnapshotMeta, setActiveSnapshotMeta] = useState(null);
  const [vitals, setVitals] = useState([]);
  const [env, setEnv] = useState([]);
  const [trail, setTrail] = useState([]);
  const [falls, setFalls] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const requestIdRef = useRef(0);
  const abortControllerRef = useRef(null);

  const queryWindow = useMemo(() => {
    if (customWindow?.from) {
      return { from: customWindow.from, to: customWindow.to || undefined };
    }
    return range;
  }, [customWindow, range]);

  const fetchHistory = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    abortControllerRef.current?.abort();

    if (!deviceId) {
      abortControllerRef.current = null;
      setVitals([]);
      setEnv([]);
      setTrail([]);
      setFalls([]);
      setError(null);
      setLoading(false);
      return;
    }

    const controller =
      typeof AbortController !== "undefined" ? new AbortController() : null;
    abortControllerRef.current = controller;
    const reqOpts = controller ? { signal: controller.signal } : undefined;

    setLoading(true);
    setError(null);
    setActiveSnapshotMeta(null);

    try {
      const [vitalsResult, envResult, trailResult, fallsResult] =
        await Promise.allSettled([
          vitalsApi.history(deviceId, queryWindow, reqOpts),
          environmentApi.history(deviceId, queryWindow, reqOpts),
          locationApi.history(deviceId, queryWindow, reqOpts),
          fallsApi.all(deviceId, reqOpts),
        ]);

      // Ignore stale or explicitly aborted responses if deviceId or range changed mid-flight
      if (requestId !== requestIdRef.current || controller?.signal.aborted) {
        return;
      }

      const results = [vitalsResult, envResult, trailResult, fallsResult];
      const rejected = results.filter(
        (r) =>
          r.status === "rejected" && r.reason?.code !== "REQUEST_CANCELLED",
      );

      setVitals(
        vitalsResult.status === "fulfilled" && Array.isArray(vitalsResult.value)
          ? vitalsResult.value
          : [],
      );

      setEnv(
        envResult.status === "fulfilled" && Array.isArray(envResult.value)
          ? envResult.value
          : [],
      );

      setTrail(
        trailResult.status === "fulfilled" && Array.isArray(trailResult.value)
          ? trailResult.value
          : [],
      );

      setFalls(
        fallsResult.status === "fulfilled" && Array.isArray(fallsResult.value)
          ? fallsResult.value
          : [],
      );

      if (rejected.length > 0) {
        const firstReason = rejected[0].reason?.message || "Failed to load some telemetry history";
        setError(
          rejected.length === results.length
            ? firstReason
            : `Partial data loaded (${rejected.length} endpoint${rejected.length > 1 ? "s" : ""} failed): ${firstReason}`,
        );
      }
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(err.message || "Failed to load history data");
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [deviceId, queryWindow]);

  const applyCustomRange = useCallback((fromIso, toIso) => {
    setCustomWindow({ from: fromIso, to: toIso || "" });
  }, []);

  const selectPresetHours = useCallback((hours) => {
    setCustomWindow(null);
    setRange(hours);
  }, []);

  const loadFulfilledSnapshot = useCallback((snapshot) => {
    if (!snapshot?.payload) return;
    requestIdRef.current += 1;
    abortControllerRef.current?.abort();
    setVitals(Array.isArray(snapshot.payload.vitals) ? snapshot.payload.vitals : []);
    setEnv(Array.isArray(snapshot.payload.environment) ? snapshot.payload.environment : []);
    setTrail(Array.isArray(snapshot.payload.locations) ? snapshot.payload.locations : []);
    setActiveSnapshotMeta({
      requestId: snapshot.requestId,
      windowStart: snapshot.windowStart,
      windowEnd: snapshot.windowEnd,
    });
    setError(null);
    setLoading(false);
  }, []);

  const updateFallLocally = useCallback((fallId, updatedFields) => {
    setFalls((prev) =>
      prev.map((item) => (item._id === fallId ? { ...item, ...updatedFields } : item)),
    );
  }, []);

  useEffect(() => {
    fetchHistory();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchHistory]);

  // Chart point arrays
  const hrPoints = useMemo(() => extractNumericSeries(vitals, "heartRate"), [vitals]);
  const spo2Points = useMemo(() => extractNumericSeries(vitals, "spo2"), [vitals]);
  const tempPoints = useMemo(() => extractNumericSeries(env, "temperature"), [env]);
  const humidityPoints = useMemo(() => extractNumericSeries(env, "humidity"), [env]);
  const pressurePoints = useMemo(() => extractNumericSeries(env, "pressure"), [env]);

  // SVG trail path string
  const trailPath = useMemo(() => {
    if (trail.length < 2) return null;

    const points = trail
      .filter((point) => isValidCoord(point.latitude) && isValidCoord(point.longitude))
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    if (points.length < 2) return null;

    const lats = points.map((p) => Number(p.latitude));
    const lngs = points.map((p) => Number(p.longitude));

    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const width = 560;
    const height = 220;
    const padding = 20;

    const normalizeX = (lng) =>
      padding + ((lng - minLng) / (maxLng - minLng || 1)) * (width - padding * 2);
    const normalizeY = (lat) =>
      height - padding - ((lat - minLat) / (maxLat - minLat || 1)) * (height - padding * 2);

    return points
      .map(
        (p, idx) =>
          `${idx ? "L" : "M"} ${normalizeX(Number(p.longitude))} ${normalizeY(Number(p.latitude))}`,
      )
      .join(" ");
  }, [trail]);

  return {
    range,
    setRange: selectPresetHours,
    customWindow,
    applyCustomRange,
    activeSnapshotMeta,
    loadFulfilledSnapshot,
    vitals,
    env,
    trail,
    falls,
    loading,
    error,
    refreshHistory: fetchHistory,
    updateFallLocally,
    hrPoints,
    spo2Points,
    tempPoints,
    humidityPoints,
    pressurePoints,
    trailPath,
  };
}
