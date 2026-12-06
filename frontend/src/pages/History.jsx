import { useState, useMemo, useRef } from "react";
import AppLayout from "../components/app/AppLayout";
import { useDevices } from "../context/DeviceContext";
import ChartCard from "../components/charts/ChartCard";
import {
  ChartCardSkeleton,
  LiveMapSkeleton,
  IncidentTimelineSkeleton,
} from "../components/common/Skeleton";
import LiveMap from "../components/LiveMap";
import ActiveRescueQueueModal from "../components/rescue/ActiveRescueQueueModal";
import HistorySharePanel from "../components/history/HistorySharePanel";
import { useTelemetryHistory, HISTORY_RANGES } from "../hooks/useTelemetryHistory";
import { fallsApi } from "../lib/apiClient";
import {
  PiArrowsClockwise,
  PiCaretLeft,
  PiCaretRight,
  PiCheckCircle,
  PiClock,
  PiFunnel,
  PiGauge,
  PiMagnifyingGlass,
  PiMapPin,
  PiNavigationArrow,
  PiShield,
  PiWarning,
  PiX,
} from "react-icons/pi";
import { maskDeviceId } from "../utils/masking";
import {
  isValidCoordinate,
  prepareFallIncidents,
  computeFallStats,
  filterFallIncidents,
} from "../utils/incidentHistory";

const STATUS_BADGE_CLASSES = {
  detected: "border-amber-500/30 bg-amber-500/15 text-amber-400",
  sos_triggered: "border-red-500/40 bg-red-500/20 text-red-400",
  confirmed_false_alarm: "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-muted)]",
  resolved: "border-emerald-500/30 bg-emerald-500/15 text-emerald-400",
};

export default function History() {
  const { selectedDeviceId, selectedDevice } = useDevices();
  const [metricFilter, setMetricFilter] = useState("all"); // 'all' | 'vitals' | 'env'
  const [fallSeverityFilter, setFallSeverityFilter] = useState("all"); // 'all' | 'severe' | 'moderate' | 'minor'
  const [fallWindowOnly, setFallWindowOnly] = useState(false);
  const [fallSearchQuery, setFallSearchQuery] = useState("");
  const [pageSize, setPageSize] = useState(10); // 10 | 20 | 50
  const [currentPage, setCurrentPage] = useState(1);

  const [focusedFall, setFocusedFall] = useState(null);
  const [triageIncident, setTriageIncident] = useState(null);
  const [isTriageOpen, setIsTriageOpen] = useState(false);
  const [updatingFallId, setUpdatingFallId] = useState(null);
  const [actionFeedback, setActionFeedback] = useState(null);

  const mapSectionRef = useRef(null);
  const incidentsSectionRef = useRef(null);

  const {
    range,
    setRange,
    customWindow,
    applyCustomRange,
    activeSnapshotMeta,
    loadFulfilledSnapshot,
    falls,
    loading,
    error,
    refreshHistory,
    updateFallLocally,
    hrPoints,
    spo2Points,
    tempPoints,
    humidityPoints,
    pressurePoints,
    trail,
  } = useTelemetryHistory(selectedDeviceId, 24);

  // Latest valid location coordinates from historical trail
  const latestLocation = useMemo(() => {
    if (!Array.isArray(trail) || trail.length === 0) return null;
    const valid = trail.filter(
      (p) => isValidCoordinate(p.latitude) && isValidCoordinate(p.longitude),
    );
    return valid.length > 0 ? valid[valid.length - 1] : null;
  }, [trail]);

  // Keep focused fall scoped to the active device
  const activeFocusedFall = useMemo(() => {
    if (!focusedFall) return null;
    if (
      focusedFall.deviceId &&
      selectedDeviceId &&
      focusedFall.deviceId.toUpperCase() !== selectedDeviceId.toUpperCase()
    ) {
      return null;
    }
    return focusedFall;
  }, [focusedFall, selectedDeviceId]);

  const mapCenterLocation = activeFocusedFall || latestLocation;

  // Sort and pre-index fall events only when `falls` array updates
  const preparedFalls = useMemo(() => prepareFallIncidents(falls), [falls]);

  // Fall counts by severity and active status
  const fallStats = useMemo(() => computeFallStats(preparedFalls), [preparedFalls]);

  // Filtered fall incidents using pre-indexed search strings
  const filteredFalls = useMemo(
    () =>
      filterFallIncidents(preparedFalls, {
        severity: fallSeverityFilter,
        query: fallSearchQuery,
        rangeHours: fallWindowOnly ? range : null,
      }),
    [preparedFalls, fallSeverityFilter, fallSearchQuery, fallWindowOnly, range],
  );

  const totalPages = Math.max(1, Math.ceil(filteredFalls.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  // Paginated slice for current page
  const paginatedFalls = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredFalls.slice(start, start + pageSize);
  }, [filteredFalls, safeCurrentPage, pageSize]);

  // Chronological timeline grouping for the items visible on this page
  const groupedFalls = useMemo(() => {
    const groups = {};
    for (const item of paginatedFalls) {
      if (!groups[item.timeGroup]) groups[item.timeGroup] = [];
      groups[item.timeGroup].push(item);
    }
    return groups;
  }, [paginatedFalls]);

  // Short timeline span covered by the current page
  const pageTimelineSpan = useMemo(() => {
    if (paginatedFalls.length === 0) return null;
    const latest = paginatedFalls[0];
    const earliest = paginatedFalls[paginatedFalls.length - 1];

    if (latest.fallDate.toDateString() === earliest.fallDate.toDateString()) {
      if (latest.shortTimeLabel === earliest.shortTimeLabel) {
        return `${latest.dateLabel} · ${latest.shortTimeLabel}`;
      }
      return `${latest.dateLabel} · ${latest.shortTimeLabel} – ${earliest.shortTimeLabel}`;
    }
    return `${latest.dateLabel} ${latest.shortTimeLabel} – ${earliest.dateLabel} ${earliest.shortTimeLabel}`;
  }, [paginatedFalls]);

  const startIndex = filteredFalls.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1;
  const endIndex = Math.min(filteredFalls.length, safeCurrentPage * pageSize);
  const chartSkeletonCount = metricFilter === "vitals" ? 2 : metricFilter === "env" ? 3 : 5;

  const handleRangeChange = (hours) => {
    setRange(hours);
    setCurrentPage(1);
    setFocusedFall(null);
  };

  const handleLocateFall = (fall) => {
    if (!isValidCoordinate(fall.latitude) || !isValidCoordinate(fall.longitude)) return;
    setFocusedFall(fall);
    mapSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleOpenTriage = (fall) => {
    setTriageIncident(fall);
    setIsTriageOpen(true);
  };

  const handleUpdateFallStatus = async (fall, nextStatus) => {
    if (!fall?._id || updatingFallId) return;
    setUpdatingFallId(fall._id);
    setActionFeedback(null);

    try {
      const updated = await fallsApi.updateStatus(fall._id, nextStatus);
      updateFallLocally(fall._id, { status: updated?.status || nextStatus });
      setActionFeedback({
        type: "success",
        text: `Incident marked as ${nextStatus.replace(/_/g, " ")}.`,
      });
    } catch (err) {
      setActionFeedback({
        type: "error",
        text: err.message || "Could not update incident status.",
      });
    } finally {
      setUpdatingFallId(null);
    }
  };

  const resetIncidentFilters = () => {
    setFallSearchQuery("");
    setFallSeverityFilter("all");
    setFallWindowOnly(false);
    setCurrentPage(1);
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-3.5">
        {/* HEADER & CONTROLS */}
        <div className="flex flex-col gap-3 rounded-[18px] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                Incident & Telemetry History
              </h1>
              {fallStats.unresolved > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    incidentsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border-[1.5px] border-amber-500 bg-transparent px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-400 transition-colors hover:bg-amber-400 hover:text-[#070D1B] cursor-pointer"
                >
                  <PiWarning className="h-3.5 w-3.5" />
                  <span>{fallStats.unresolved} Open Incident{fallStats.unresolved > 1 ? "s" : ""}</span>
                </button>
              )}
            </div>
            <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-medium text-[var(--text-secondary)]">
              {selectedDevice ? (
                <>
                  <span>{selectedDevice.deviceName || selectedDevice.name || "TrailGuard Wearable"}</span>
                  <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {maskDeviceId(selectedDevice.deviceId)}
                  </span>
                  <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
                  <span className="font-mono text-xs text-teal-400">
                    Last {range}h window
                  </span>
                </>
              ) : (
                <span>No wearable selected</span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Range Selector */}
            <div
              className="flex rounded-lg border border-[var(--border-default)] bg-[var(--surface-elevated)] p-1"
              role="group"
              aria-label="Telemetry time window"
            >
              {HISTORY_RANGES.map((item) => {
                const isActive = !customWindow?.from && range === item.hours;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleRangeChange(item.hours)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      isActive
                        ? "border border-teal-500/30 bg-[var(--brand-teal-subtle)] text-[var(--brand-teal-light)] shadow-sm font-bold"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={refreshHistory}
              disabled={loading || !selectedDeviceId}
              aria-label="Refresh telemetry and incident history"
              className="inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-transparent px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <PiArrowsClockwise className={`h-3.5 w-3.5 ${loading ? "animate-spin text-teal-400" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* CUSTOM DATE RANGE & USER CONSENT PULL PANEL */}
        <HistorySharePanel
          deviceId={selectedDeviceId}
          customWindow={customWindow}
          onApplyCustomRange={(fromIso, toIso) => {
            applyCustomRange(fromIso, toIso);
            setCurrentPage(1);
            setFocusedFall(null);
          }}
          onLoadSnapshot={loadFulfilledSnapshot}
        />

        {activeSnapshotMeta && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-500/30 bg-teal-500/10 px-4 py-2 text-xs text-teal-400">
            <span>
              Viewing consented user snapshot ({new Date(activeSnapshotMeta.windowStart).toLocaleDateString()} –{" "}
              {new Date(activeSnapshotMeta.windowEnd).toLocaleDateString()})
            </span>
            <button
              type="button"
              onClick={refreshHistory}
              className="rounded-lg border border-teal-500/35 px-2.5 py-1 font-semibold hover:bg-teal-500/20 cursor-pointer"
            >
              Return to Cloud Window
            </button>
          </div>
        )}

        {/* NON-SILENT ERROR BANNER */}
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-400"
          >
            <div className="flex items-center gap-2 font-medium">
              <PiWarning className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={refreshHistory}
              className="rounded-lg border-[1.5px] border-red-400 bg-transparent px-3 py-1 font-semibold text-red-300 transition-colors hover:bg-red-500 hover:border-red-500 hover:text-white cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* METRIC CATEGORY TABS */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-default)] pb-2.5 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 font-bold text-[var(--text-secondary)]">
              <PiFunnel className="h-4 w-4 text-teal-400" />
              Filter:
            </span>
            {[
              { id: "all", label: "All Charts (5)" },
              { id: "vitals", label: "Biometrics (2)" },
              { id: "env", label: "Environment (3)" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMetricFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  metricFilter === tab.id
                    ? "bg-[var(--surface-elevated)] text-[var(--action-primary)] font-bold border border-teal-500/30"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            {metricFilter === "vitals" ? "2" : metricFilter === "env" ? "3" : "5"} sensor charts · {range}h range
          </span>
        </div>

        {/* SCALED TREND CHARTS GRID */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {loading ? (
            Array.from({ length: chartSkeletonCount }).map((_, idx) => (
              <ChartCardSkeleton
                key={idx}
                className={
                  metricFilter !== "vitals" && idx === chartSkeletonCount - 1
                    ? "lg:col-span-2"
                    : ""
                }
              />
            ))
          ) : (
            <>
              {(metricFilter === "all" || metricFilter === "vitals") && (
                <>
                  <ChartCard
                    title="Heart Rate"
                    points={hrPoints}
                    color="var(--action-destructive)"
                    unit="bpm"
                    sensorType="heart"
                    normalRange="Norm: 60-100"
                  />
                  <ChartCard
                    title="Blood Oxygen"
                    points={spo2Points}
                    color="var(--status-optimal)"
                    unit="% SpO₂"
                    sensorType="oxygen"
                    normalRange="Norm: 95-100%"
                  />
                </>
              )}

              {(metricFilter === "all" || metricFilter === "env") && (
                <>
                  <ChartCard
                    title="Temperature"
                    points={tempPoints}
                    color="var(--status-warning)"
                    unit="°C"
                    sensorType="temperature"
                    normalRange="Mild: 18-26°C"
                  />
                  <ChartCard
                    title="Humidity"
                    points={humidityPoints}
                    color="var(--status-info)"
                    unit="%"
                    sensorType="humidity"
                    normalRange="Comfort: 30-60%"
                  />
                  <ChartCard
                    title="Pressure"
                    points={pressurePoints}
                    color="var(--status-info)"
                    unit="hPa"
                    sensorType="pressure"
                    normalRange="Std: 1000-1025"
                    className="lg:col-span-2"
                  />
                </>
              )}
            </>
          )}
        </div>

        {/* PROMINENT GPS MOVEMENT MAP (LARGE INTERACTIVE VIEW) */}
        <div ref={mapSectionRef}>
          {loading && !mapCenterLocation ? (
            <LiveMapSkeleton />
          ) : (
            <div className="flex flex-col rounded-[22px] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/10 text-[var(--brand-teal)]">
                    <PiMapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                      GPS Route & Location Trail
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Recorded GPS waypoints and movement path ({range}h window)
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeFocusedFall && (
                    <button
                      type="button"
                      onClick={() => setFocusedFall(null)}
                      className="inline-flex items-center gap-1 rounded-lg border-[1.5px] border-amber-500 bg-transparent px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-400 transition-colors hover:bg-amber-400 hover:text-[#070D1B] cursor-pointer"
                    >
                      <span>Focused Incident</span>
                      <PiX className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {mapCenterLocation && (
                    <span className="rounded-full border border-[var(--border-default)] bg-[var(--surface-elevated)] px-3 py-1 font-mono text-xs text-[var(--text-secondary)]">
                      {Number(mapCenterLocation.latitude).toFixed(5)}, {Number(mapCenterLocation.longitude).toFixed(5)}
                    </span>
                  )}
                </div>
              </div>

              <div className="h-[360px] overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--surface-elevated)] sm:h-[400px]">
                {mapCenterLocation ? (
                  <LiveMap
                    latitude={mapCenterLocation.latitude}
                    longitude={mapCenterLocation.longitude}
                    trail={trail}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">
                    No GPS coordinates recorded for this {range}h window.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* FALL INCIDENTS CATEGORIZED TIMELINE */}
        <div
          ref={incidentsSectionRef}
          className="flex flex-col rounded-[22px] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 shadow-sm"
        >
          {/* Header & Badges */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
                <PiShield className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                  Fall Incidents Timeline
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Impact alerts, sensor readings, and resolution status
                </p>
              </div>
            </div>

            {fallStats.all > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                <span className="rounded-full border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-[var(--text-secondary)]">
                  Total: <strong className="text-[var(--text-primary)]">{fallStats.all}</strong>
                </span>
                {fallStats.severe > 0 && (
                  <span className="rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 font-bold text-red-400">
                    {fallStats.severe} Severe
                  </span>
                )}
                {fallStats.moderate > 0 && (
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-bold text-amber-400">
                    {fallStats.moderate} Moderate
                  </span>
                )}
              </div>
            )}
          </div>

          {actionFeedback && (
            <div
              role="status"
              className={`mb-3 flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium ${
                actionFeedback.type === "error"
                  ? "border-red-500/30 bg-red-500/10 text-red-400"
                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
              }`}
            >
              <span>{actionFeedback.text}</span>
              <button
                type="button"
                onClick={() => setActionFeedback(null)}
                aria-label="Dismiss notification"
                className="opacity-70 hover:opacity-100 cursor-pointer"
              >
                <PiX className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Filter & Search Toolbar */}
          {falls.length > 0 && (
            <div className="mb-3 flex flex-col gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-elevated)] p-2 lg:flex-row lg:items-center lg:justify-between">
              {/* Severity & Window Chips */}
              <div className="flex flex-wrap items-center gap-1">
                {[
                  {
                    id: "all",
                    label: `All (${fallStats.all})`,
                    activeClass: "bg-[var(--brand-teal-subtle)] text-[var(--brand-teal-light)] border border-teal-500/30 font-bold",
                    inactiveClass: "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  },
                  {
                    id: "severe",
                    label: `Severe (${fallStats.severe})`,
                    activeClass: "bg-red-500/25 text-red-400 border border-red-500/40 font-bold",
                    inactiveClass: "text-[var(--text-secondary)] hover:text-red-400",
                  },
                  {
                    id: "moderate",
                    label: `Moderate (${fallStats.moderate})`,
                    activeClass: "bg-amber-500/25 text-amber-400 border border-amber-500/40 font-bold",
                    inactiveClass: "text-[var(--text-secondary)] hover:text-amber-400",
                  },
                  ...(fallStats.minor > 0
                    ? [
                        {
                          id: "minor",
                          label: `Minor (${fallStats.minor})`,
                          activeClass: "bg-teal-500/25 text-teal-300 border border-teal-500/40 font-bold",
                          inactiveClass: "text-[var(--text-secondary)] hover:text-teal-300",
                        },
                      ]
                    : []),
                ].map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => {
                      setFallSeverityFilter(chip.id);
                      setCurrentPage(1);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                      fallSeverityFilter === chip.id ? chip.activeClass : chip.inactiveClass
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}

                <span className="mx-1 h-4 w-px bg-[var(--border-default)]" aria-hidden="true" />

                <button
                  type="button"
                  onClick={() => {
                    setFallWindowOnly((prev) => !prev);
                    setCurrentPage(1);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                    fallWindowOnly
                      ? "bg-[var(--brand-teal-subtle)] text-[var(--brand-teal-light)] border border-teal-500/30 font-bold"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                  title={`Toggle between all recorded incidents and the last ${range}h`}
                >
                  {fallWindowOnly ? `Last ${range}h Only` : "All Time"}
                </button>
              </div>

              {/* Quick Search Input */}
              <div className="relative flex items-center">
                <PiMagnifyingGlass className="absolute left-2.5 h-3.5 w-3.5 text-[var(--text-muted)] pointer-events-none" />
                <input
                  type="text"
                  aria-label="Search fall incidents"
                  value={fallSearchQuery}
                  onChange={(e) => {
                    setFallSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search time, severity, or status..."
                  className="w-full lg:w-60 rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] py-1.5 pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-teal-500/50 focus:outline-none"
                />
                {fallSearchQuery && (
                  <button
                    type="button"
                    aria-label="Clear incident search"
                    onClick={() => {
                      setFallSearchQuery("");
                      setCurrentPage(1);
                    }}
                    className="absolute right-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <PiX className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Timeline Scrollable View */}
          <div className="max-h-[420px] overflow-y-auto rounded-xl border border-[var(--border-default)] bg-[var(--surface-elevated)] p-3.5">
            {loading ? (
              <IncidentTimelineSkeleton rows={3} />
            ) : error && falls.length === 0 ? (
              <div className="flex h-24 flex-col items-center justify-center gap-2 text-xs text-red-400">
                <div className="flex items-center gap-1.5 font-medium">
                  <PiWarning className="h-4 w-4" />
                  <span>Unable to verify fall history right now.</span>
                </div>
                <button
                  type="button"
                  onClick={refreshHistory}
                  className="rounded-lg border-[1.5px] border-red-400 bg-transparent px-3 py-1 font-semibold text-red-300 hover:bg-red-500 hover:border-red-500 hover:text-white transition-colors cursor-pointer"
                >
                  Retry Load
                </button>
              </div>
            ) : falls.length === 0 ? (
              <div className="flex h-20 flex-col items-center justify-center gap-1 text-xs text-emerald-400">
                <PiCheckCircle className="h-5 w-5 text-emerald-400" />
                <span>No fall incidents recorded for this device.</span>
              </div>
            ) : filteredFalls.length === 0 ? (
              <div className="flex h-24 flex-col items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
                <p>
                  No fall incidents found matching your current{" "}
                  {fallWindowOnly ? `${range}h window and ` : ""}filters.
                </p>
                <button
                  type="button"
                  onClick={resetIncidentFilters}
                  className="rounded-lg border-[1.5px] border-[var(--border-strong)] bg-transparent px-3 py-1 font-semibold text-teal-400 hover:border-teal-400 hover:bg-teal-400 hover:text-[#070D1B] transition-colors cursor-pointer"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {Object.entries(groupedFalls).map(([groupTitle, items]) => (
                  <div key={groupTitle} className="space-y-2">
                    {/* Time Category Header */}
                    <div className="sticky top-0 z-10 flex items-center gap-2 bg-[var(--surface-elevated)] py-1">
                      <PiClock className="h-3 w-3 text-teal-400" />
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        {groupTitle}
                      </span>
                      <span className="rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-0.2 font-mono text-[10px] text-[var(--text-muted)]">
                        {items.length} {items.length === 1 ? "incident" : "incidents"}
                      </span>
                      <div className="flex-1 border-t border-[var(--border-default)] opacity-50" />
                    </div>

                    {/* Timeline Node List */}
                    <div className="relative pl-5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[var(--border-default)] space-y-2.5">
                      {items.map((item) => {
                        const fall = item.raw;
                        const isSevere = item.severity === "severe";
                        const isMinor = item.severity === "minor";
                        const isFocused = activeFocusedFall?._id && activeFocusedFall._id === fall._id;
                        const isUpdating = updatingFallId === fall._id;
                        const isActionableStatus =
                          item.status === "detected" || item.status === "sos_triggered";
                        const statusClass =
                          STATUS_BADGE_CLASSES[item.status] ||
                          "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-muted)]";

                        return (
                          <div
                            key={item.key}
                            className={`relative flex flex-col gap-2.5 rounded-xl border bg-[var(--surface-card)] p-3 text-xs shadow-xs transition sm:flex-row sm:items-center sm:justify-between ${
                              isFocused
                                ? "border-teal-500/50 ring-1 ring-teal-500/30"
                                : "border-[var(--border-default)] hover:border-teal-500/30"
                            }`}
                          >
                            {/* Dot on Spine */}
                            <span
                              className={`absolute -left-[17px] top-4 h-2.5 w-2.5 rounded-full border-2 border-[var(--surface-card)] ${
                                isSevere
                                  ? "bg-red-500"
                                  : isMinor
                                    ? "bg-teal-400"
                                    : "bg-amber-400"
                              }`}
                              style={{
                                boxShadow: isSevere
                                  ? "0 0 8px oklch(0.65 0.22 25 / 0.7)"
                                  : isMinor
                                    ? "0 0 8px oklch(0.75 0.14 175 / 0.7)"
                                    : "0 0 8px oklch(0.78 0.16 75 / 0.7)",
                              }}
                            />

                            {/* Left: Time & Location */}
                            <div className="flex flex-col gap-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                                  {item.timeLabel}
                                </span>
                                <span className="rounded-md border border-[var(--border-default)] bg-[var(--surface-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                                  {item.relativeTime}
                                </span>
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                    isSevere
                                      ? "bg-red-500/20 text-red-400 border border-red-500/30"
                                      : isMinor
                                        ? "bg-teal-500/20 text-teal-300 border border-teal-500/30"
                                        : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                  }`}
                                >
                                  {fall.severity || "Moderate"}
                                </span>
                                <span
                                  className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold capitalize ${statusClass}`}
                                >
                                  {item.statusLabel}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                                <span className="inline-flex items-center gap-1 font-mono text-[10px]">
                                  <PiMapPin className="h-3 w-3 text-teal-400" />
                                  {item.coordText}
                                </span>
                                {isValidCoordinate(fall.totalAcceleration) && (
                                  <span className="rounded-md border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                                    Impact: <strong>{Number(fall.totalAcceleration).toFixed(1)}g</strong>
                                  </span>
                                )}
                                {isValidCoordinate(fall.tiltAngle) && (
                                  <span className="rounded-md border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                                    Tilt: <strong>{Number(fall.tiltAngle).toFixed(0)}°</strong>
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Right: Interactive Actions */}
                            <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                              {item.hasValidLocation && (
                                <button
                                  type="button"
                                  onClick={() => handleLocateFall(fall)}
                                  className="inline-flex items-center gap-1 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-transparent px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] cursor-pointer"
                                  title="Focus coordinates on GPS map"
                                >
                                  <PiNavigationArrow className="h-3 w-3" />
                                  <span>Locate</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleOpenTriage(fall)}
                                className="inline-flex items-center gap-1 rounded-lg border-[1.5px] border-teal-400 bg-transparent px-2.5 py-1 text-[11px] font-semibold text-teal-400 transition-colors hover:bg-teal-400 hover:text-[#070D1B] cursor-pointer"
                                title="Inspect kinematic risk breakdown and rescue triage"
                              >
                                <PiGauge className="h-3 w-3" />
                                <span>Triage</span>
                              </button>

                              {fall._id && isActionableStatus && (
                                <>
                                  <button
                                    type="button"
                                    disabled={isUpdating}
                                    onClick={() => handleUpdateFallStatus(fall, "confirmed_false_alarm")}
                                    className="rounded-lg border-[1.5px] border-[var(--border-strong)] bg-transparent px-2 py-1 text-[11px] font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] disabled:opacity-50 cursor-pointer"
                                  >
                                    False Alarm
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isUpdating}
                                    onClick={() => handleUpdateFallStatus(fall, "resolved")}
                                    className="rounded-lg border-[1.5px] border-emerald-400 bg-transparent px-2 py-1 text-[11px] font-semibold text-emerald-400 transition-colors hover:bg-emerald-400 hover:text-[#070D1B] disabled:opacity-50 cursor-pointer"
                                  >
                                    Resolve
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pagination & Short Timeline Bar */}
          {filteredFalls.length > 0 && (
            <div className="mt-3 flex flex-col gap-2.5 border-t border-[var(--border-default)] pt-3 text-xs sm:flex-row sm:items-center sm:justify-between">
              {/* Left: Summary text & Current Page Timeline Window */}
              <div className="flex flex-wrap items-center gap-2 text-[var(--text-secondary)]">
                <span>
                  Showing <strong className="text-[var(--text-primary)]">{startIndex}–{endIndex}</strong> of{" "}
                  <strong className="text-[var(--text-primary)]">{filteredFalls.length}</strong> incidents
                </span>

                {pageTimelineSpan && (
                  <div className="flex items-center gap-1.5 rounded-md border border-teal-500/25 bg-teal-500/10 px-2 py-0.5 text-[11px] font-medium text-[var(--brand-teal)]">
                    <PiClock className="h-3 w-3" />
                    <span>Timeline: {pageTimelineSpan}</span>
                  </div>
                )}
              </div>

              {/* Right: Items per page selector & Page navigation */}
              <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
                <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                  <span className="text-[11px]">Show:</span>
                  <div className="flex rounded-lg border border-[var(--border-default)] bg-[var(--surface-elevated)] p-0.5">
                    {[10, 20, 50].map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => {
                          setPageSize(size);
                          setCurrentPage(1);
                        }}
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold transition cursor-pointer ${
                          pageSize === size
                            ? "bg-[var(--brand-teal-subtle)] text-[var(--brand-teal-light)] border border-teal-500/30"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Page Navigation Prev / Next */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous incidents page"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={safeCurrentPage <= 1}
                    className="flex h-7 items-center gap-1 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-transparent px-2.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
                  >
                    <PiCaretLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </button>

                  <span className="px-2 font-mono text-[11px] text-[var(--text-secondary)]">
                    Page <strong className="text-[var(--text-primary)]">{safeCurrentPage}</strong> of{" "}
                    <strong className="text-[var(--text-primary)]">{totalPages}</strong>
                  </span>

                  <button
                    type="button"
                    aria-label="Next incidents page"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safeCurrentPage >= totalPages}
                    className="flex h-7 items-center gap-1 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-transparent px-2.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
                  >
                    <span>Next</span>
                    <PiCaretRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Rescue Operations & Kinematic Risk Triage Modal */}
      <ActiveRescueQueueModal
        isOpen={isTriageOpen}
        onClose={() => setIsTriageOpen(false)}
        initialIncident={triageIncident}
      />
    </AppLayout>
  );
}
