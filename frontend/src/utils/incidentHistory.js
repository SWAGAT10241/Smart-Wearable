/**
 * Pure leaf utilities for incident history indexing, filtering, and formatting.
 * Must remain free of UI/context/page imports to preserve an acyclic dependency graph.
 */

export function isValidCoordinate(value) {
  return (
    value !== null &&
    value !== undefined &&
    value !== "" &&
    Number.isFinite(Number(value))
  );
}

export function formatRelativeTime(date, nowMs = Date.now()) {
  const targetMs = date instanceof Date ? date.getTime() : new Date(date).getTime();
  if (!Number.isFinite(targetMs)) return "Unknown";

  const diffMs = nowMs - targetMs;
  if (diffMs < 0) return "Just now";
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export function getTimeGroup(date, dayContext) {
  const now = dayContext?.now || new Date();
  const todayStr = dayContext?.todayStr || now.toDateString();
  const yesterdayStr =
    dayContext?.yesterdayStr ||
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toDateString();
  const nowMs = dayContext?.nowMs ?? now.getTime();

  const dateStr = date.toDateString();
  if (dateStr === todayStr) {
    const diffHours = (nowMs - date.getTime()) / (1000 * 60 * 60);
    return diffHours <= 1 ? "Within Last Hour" : "Earlier Today";
  }
  if (dateStr === yesterdayStr) return "Yesterday";
  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function prepareFallIncidents(falls = [], now = new Date()) {
  if (!Array.isArray(falls) || falls.length === 0) return [];

  const nowMs = now.getTime();
  const dayContext = {
    now,
    nowMs,
    todayStr: now.toDateString(),
    yesterdayStr: new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 1,
    ).toDateString(),
  };

  return [...falls]
    .map((fall, idx) => {
      const fallDate = new Date(fall?.timestamp || 0);
      const timestampMs = Number.isFinite(fallDate.getTime()) ? fallDate.getTime() : 0;
      return { fall, fallDate, timestampMs, idx };
    })
    .sort((a, b) => b.timestampMs - a.timestampMs)
    .map(({ fall, fallDate, timestampMs, idx }) => {
      const severity = (fall.severity || "moderate").toLowerCase();
      const status = (fall.status || "detected").toLowerCase();
      const statusLabel = status.replace(/_/g, " ");
      const hasValidLocation =
        isValidCoordinate(fall.latitude) && isValidCoordinate(fall.longitude);

      const coordText = hasValidLocation
        ? `${Number(fall.latitude).toFixed(5)}, ${Number(fall.longitude).toFixed(5)}`
        : "Location unavailable";

      const searchCoordText = hasValidLocation
        ? `${Number(fall.latitude).toFixed(4)}, ${Number(fall.longitude).toFixed(4)}`
        : "";

      const timeLabel = fallDate.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      const shortTimeLabel = fallDate.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      const dateLabel = fallDate.toLocaleDateString([], {
        month: "short",
        day: "numeric",
      });

      const impactStr = isValidCoordinate(fall.totalAcceleration)
        ? `${Number(fall.totalAcceleration).toFixed(1)}g`
        : "";
      const tiltStr = isValidCoordinate(fall.tiltAngle)
        ? `${Number(fall.tiltAngle).toFixed(0)}°`
        : "";

      const searchHaystack = [
        shortTimeLabel,
        timeLabel,
        dateLabel,
        severity,
        status,
        statusLabel,
        searchCoordText,
        impactStr,
        tiltStr,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return {
        raw: fall,
        key: fall._id || `${fall.timestamp || "unknown"}-${idx}`,
        timestampMs,
        fallDate,
        timeLabel,
        shortTimeLabel,
        dateLabel,
        relativeTime: formatRelativeTime(fallDate, nowMs),
        timeGroup: getTimeGroup(fallDate, dayContext),
        severity,
        status,
        statusLabel,
        hasValidLocation,
        coordText,
        searchHaystack,
      };
    });
}

export function computeFallStats(preparedFalls = []) {
  const counts = { all: preparedFalls.length, severe: 0, moderate: 0, minor: 0, unresolved: 0 };
  for (const item of preparedFalls) {
    if (item.severity === "severe") counts.severe++;
    else if (item.severity === "minor") counts.minor++;
    else counts.moderate++;

    if (item.status === "detected" || item.status === "sos_triggered") {
      counts.unresolved++;
    }
  }
  return counts;
}

export function filterFallIncidents(
  preparedFalls = [],
  { severity = "all", query = "", rangeHours = null, nowMs = Date.now() } = {},
) {
  const normalizedQuery = query.trim().toLowerCase();
  const minTimestampMs =
    Number.isFinite(rangeHours) && rangeHours > 0
      ? nowMs - rangeHours * 60 * 60 * 1000
      : null;

  return preparedFalls.filter((item) => {
    if (minTimestampMs !== null && item.timestampMs < minTimestampMs) {
      return false;
    }
    if (severity !== "all" && item.severity !== severity) {
      return false;
    }
    if (normalizedQuery && !item.searchHaystack.includes(normalizedQuery)) {
      return false;
    }
    return true;
  });
}
