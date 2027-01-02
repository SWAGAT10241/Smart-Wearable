import { useEffect, useState, useMemo, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  TbAlertTriangle,
  TbArrowBackUp,
  TbChevronLeft,
  TbChevronRight,
  TbCircleCheck,
  TbClock,
  TbGauge,
  TbMapPin,
  TbNavigation,
  TbRefresh,
  TbSearch,
  TbShieldCheck,
  TbX,
} from "react-icons/tb";
import AppLayout from "../components/app/AppLayout";
import Breadcrumb from "../components/common/Breadcrumb";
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
  isValidCoordinate,
  prepareFallIncidents,
  computeFallStats,
  filterFallIncidents,
} from "../utils/incidentHistory";

const STATUS_BADGE_CLASSES = {
  detected: "border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-400",
  sos_triggered: "border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-400",
  confirmed_false_alarm: "border-(--border-default) bg-(--surface-elevated) text-(--text-muted)",
  resolved: "border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
};

const HISTORY_VIEWS = [
  { id: "incidents", label: "Incidents & Map" },
  { id: "location", label: "Location Data" },
  { id: "charts", label: "Telemetry Charts" },
];

const CHART_FILTERS = [
  { id: "all", label: "All Charts (5)" },
  { id: "vitals", label: "Biometrics (2)" },
  { id: "env", label: "Environment (3)" },
];

export default function History() {
  const { selectedDeviceId, selectedDevice } = useDevices();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlView = searchParams.get("view");
  const initialView = ["incidents", "location", "charts"].includes(urlView)
    ? urlView
    : "incidents";

  const urlMetric = searchParams.get("metric");
  const initialMetric = ["all", "vitals", "env"].includes(urlMetric)
    ? urlMetric
    : "all";

  const urlRange = Number.parseInt(searchParams.get("range") || "", 10);
  const initialRange = HISTORY_RANGES.some((item) => item.hours === urlRange)
    ? urlRange
    : 24;

  const [activeView, setActiveView] = useState(initialView); // 'incidents' | 'location' | 'charts'
  const [metricFilter, setMetricFilter] = useState(initialMetric); // 'all' | 'vitals' | 'env'
  const [fallSeverityFilter, setFallSeverityFilter] = useState("all"); // 'all' | 'severe' | 'moderate' | 'minor'
  const [fallWindowOnly, setFallWindowOnly] = useState(false);
  const [fallSearchQuery, setFallSearchQuery] = useState("");
  const [pageSize, setPageSize] = useState(10); // 10 | 20 | 50
  const [currentPage, setCurrentPage] = useState(1);

  const [focusedFall, setFocusedFall] = useState(null);
  const [triageIncident, setTriageIncident] = useState(null);
  const [isTriageOpen, setIsTriageOpen] = useState(false);
  const [updatingFallId, setUpdatingFallId] = useState(null);
  const [selectedFallIds, setSelectedFallIds] = useState([]);
  const [bulkUpdating, setBulkUpdating] = useState(false);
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
  } = useTelemetryHistory(selectedDeviceId, initialRange);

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
  const showIncidents = activeView === "incidents";
  const showLocationOnly = activeView === "location";
  const showCharts = activeView === "charts";

  const syncQueryParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v === undefined || v === null || v === "") {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    }
    setSearchParams(next, { replace: true });
  };

  const handleViewChange = (nextView) => {
    setActiveView(nextView);
    syncQueryParams({ view: nextView });
  };

  const handleMetricFilterChange = (nextMetric) => {
    setMetricFilter(nextMetric);
    syncQueryParams({ metric: nextMetric });
  };

  const handleRangeChange = (hours) => {
    setRange(hours);
    syncQueryParams({ range: hours });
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

  useEffect(() => {
    if (!actionFeedback?.onUndo) return undefined;
    const timer = setTimeout(() => setActionFeedback(null), 10000);
    return () => clearTimeout(timer);
  }, [actionFeedback]);

  const toggleFallSelection = (fallId) => {
    if (!fallId) return;
    setSelectedFallIds((prev) =>
      prev.includes(fallId) ? prev.filter((id) => id !== fallId) : [...prev, fallId],
    );
  };

  const handleBulkUpdateStatus = async (nextStatus) => {
    if (selectedFallIds.length === 0 || bulkUpdating) return;
    setBulkUpdating(true);
    setActionFeedback(null);

    try {
      const targetIds = [...selectedFallIds];
      await Promise.all(targetIds.map((id) => fallsApi.updateStatus(id, nextStatus)));
      for (const id of targetIds) {
        updateFallLocally(id, { status: nextStatus });
      }
      setSelectedFallIds([]);
      setActionFeedback({
        type: "success",
        text: `Updated ${targetIds.length} selected ${targetIds.length === 1 ? "incident" : "incidents"} to ${nextStatus.replace(/_/g, " ")}.`,
      });
    } catch (err) {
      setActionFeedback({
        type: "error",
        text: err?.message || "Could not update selected incidents.",
      });
    } finally {
      setBulkUpdating(false);
    }
  };

  const handleUpdateFallStatus = async (fall, nextStatus) => {
    if (!fall?._id || updatingFallId) return;
    const previousStatus = fall.status || "detected";
    setUpdatingFallId(fall._id);
    setActionFeedback(null);

    try {
      const updated = await fallsApi.updateStatus(fall._id, nextStatus);
      updateFallLocally(fall._id, { status: updated?.status || nextStatus });
      setActionFeedback({
        type: "success",
        text: `Marked as ${nextStatus.replace(/_/g, " ")}.`,
        onUndo: async () => {
          const reverted = await fallsApi.updateStatus(fall._id, previousStatus);
          updateFallLocally(fall._id, { status: reverted?.status || previousStatus });
          setActionFeedback({
            type: "success",
            text: `Restored to ${previousStatus.replace(/_/g, " ")}.`,
          });
        },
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

  const handleUndoFeedback = async () => {
    if (!actionFeedback?.onUndo || updatingFallId) return;
    try {
      await actionFeedback.onUndo();
    } catch (err) {
      setActionFeedback({
        type: "error",
        text: err.message || "Could not undo incident status change.",
      });
    }
  };

  const resetIncidentFilters = () => {
    setFallSearchQuery("");
    setFallSeverityFilter("all");
    setFallWindowOnly(false);
    setCurrentPage(1);
  };

  const renderMapCard = (expandedHeight = false) => (
    <div ref={mapSectionRef} className="flex h-full flex-col">
      {loading && !mapCenterLocation ? (
        <LiveMapSkeleton />
      ) : (
        <div className="flex h-full flex-col rounded-(--card-radius) border border-(--border-default) bg-(--surface-card) p-4 shadow-(--shadow-card)">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-(--radius-md) border border-teal-500/30 bg-teal-500/10 text-teal-600 dark:text-teal-400">
                <TbMapPin className="h-5 w-5" strokeWidth={1.85} />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-(--text-primary)">
                  GPS Route & Location Trail
                </h2>
                <p className="text-xs text-(--text-secondary)">
                  {trail.length} waypoints · {range}h
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeFocusedFall && (
                <button
                  type="button"
                  onClick={() => setFocusedFall(null)}
                  className="inline-flex min-h-8 items-center gap-1 rounded-(--btn-radius) border-[1.5px] border-amber-500/60 bg-amber-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-amber-700 dark:text-amber-400 transition-colors hover:bg-amber-500 hover:text-(--text-on-action) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) cursor-pointer"
                >
                  <span>Clear focus</span>
                  <TbX className="h-3.5 w-3.5" strokeWidth={1.85} />
                </button>
              )}
              {mapCenterLocation && (
                <span className="rounded-sm border border-(--border-default) bg-(--surface-elevated) px-2.5 py-1 font-mono text-xs text-(--text-secondary)">
                  {Number(mapCenterLocation.latitude).toFixed(5)},{" "}
                  {Number(mapCenterLocation.longitude).toFixed(5)}
                </span>
              )}
            </div>
          </div>

          <div
            className={`overflow-hidden rounded-(--radius-md) border border-(--border-default) bg-(--surface-elevated) ${
              expandedHeight ? "h-115" : "h-90 flex-1 min-h-85"
            }`}
          >
            <LiveMap
              latitude={mapCenterLocation?.latitude}
              longitude={mapCenterLocation?.longitude}
              trail={trail}
            />
          </div>
        </div>
      )}
    </div>
  );

  return (
    <AppLayout>
      <div className="flex flex-col gap-6">
        <Breadcrumb
          items={[
            { label: "Dashboard", to: "/dashboard" },
            { label: "History" },
          ]}
        />
        {/* HEADER & CONTROLS */}
        <div className="flex flex-col gap-3 rounded-(--card-radius) border border-(--border-default) bg-(--surface-card) p-4 shadow-(--shadow-card) sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[var(--tracking-24)] sm:tracking-[var(--tracking-32)] text-(--text-primary)">
                History
              </h1>
              {fallStats.unresolved > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveView("incidents");
                    incidentsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className="inline-flex items-center gap-1 rounded-(--btn-radius) border-[1.5px] border-amber-500/60 bg-amber-500/10 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-700 dark:text-amber-400 transition-colors hover:bg-amber-500 hover:text-(--text-on-action) cursor-pointer"
                >
                  <TbAlertTriangle className="h-3.5 w-3.5" strokeWidth={1.85} />
                  <span>
                    {fallStats.unresolved} Open
                  </span>
                </button>
              )}
            </div>
            <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-medium text-(--text-secondary)">
              {selectedDevice ? (
                <span>{selectedDevice.deviceName || selectedDevice.name || "TrailGuard Wearable"}</span>
              ) : (
                <span>
                  No device selected —{" "}
                  <Link
                    to="/settings?tab=wearables"
                    className="font-semibold text-teal-700 dark:text-teal-400 underline underline-offset-2 hover:opacity-80"
                  >
                    Pair a wearable
                  </Link>
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Range Selector */}
            <div
              className="flex rounded-(--btn-radius) border border-(--border-default) bg-(--surface-elevated) p-1"
              role="group"
              aria-label="Time range"
            >
              {HISTORY_RANGES.map((item) => {
                const isActive = !customWindow?.from && range === item.hours;
                return (
                  <button
                    key={item.label}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleRangeChange(item.hours)}
                    className={`min-h-10 sm:min-h-9.5 rounded-(--btn-radius) px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) cursor-pointer ${
                      isActive
                        ? "border border-teal-500/30 bg-(--surface-card) text-teal-700 dark:text-teal-300 shadow-xs font-bold"
                        : "text-(--text-secondary) hover:text-(--text-primary)"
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
              aria-label="Refresh history"
              className="inline-flex min-h-10 sm:min-h-9.5 items-center gap-2 rounded-(--btn-radius) border-[1.5px] border-(--border-default) bg-transparent px-3.5 py-2 text-xs font-semibold text-(--text-secondary) transition-colors hover:border-(--border-strong) hover:bg-(--surface-hover) hover:text-(--text-primary) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <TbRefresh
                className={`h-3.5 w-3.5 ${loading ? "animate-spin motion-reduce:animate-none text-teal-600 dark:text-teal-400" : ""}`}
                strokeWidth={1.85}
              />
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
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-(--radius-lg) border border-teal-500/30 bg-teal-500/10 px-4 py-2 text-xs text-teal-700 dark:text-teal-400">
            <span>
              Shared snapshot ({new Date(activeSnapshotMeta.windowStart).toLocaleDateString()} –{" "}
              {new Date(activeSnapshotMeta.windowEnd).toLocaleDateString()})
            </span>
            <button
              type="button"
              onClick={refreshHistory}
              className="rounded-(--btn-radius) border border-teal-500/35 px-2.5 py-1 font-semibold hover:bg-teal-500/20 cursor-pointer"
            >
              Back to live window
            </button>
          </div>
        )}

        {/* NON-SILENT ERROR BANNER */}
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-(--radius-lg) border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-400"
          >
            <div className="flex items-center gap-2 font-medium">
              <TbAlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.85} />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={refreshHistory}
              className="rounded-(--btn-radius) border-[1.5px] border-rose-500/60 bg-transparent px-3 py-1 font-semibold text-rose-700 dark:text-rose-300 transition-colors hover:bg-rose-500 hover:border-rose-500 hover:text-(--text-on-action) cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* 3-SEGMENT FILTER PICKER */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--border-default) pb-3 text-sm">
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-(--btn-radius) border border-(--border-default) bg-(--surface-elevated) p-1"
            role="group"
            aria-label="Switch view"
          >
            {HISTORY_VIEWS.map((view) => {
              const isSelected = activeView === view.id;
              return (
                <button
                  key={view.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleViewChange(view.id)}
                  className={`min-h-10 sm:min-h-8 rounded-(--btn-radius-sm) px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) cursor-pointer ${
                    isSelected
                      ? "border border-teal-500/30 bg-(--surface-card) text-teal-700 dark:text-teal-300 shadow-xs font-bold"
                      : "border border-transparent text-(--text-secondary) hover:text-(--text-primary)"
                  }`}
                >
                  {view.label}
                </button>
              );
            })}
          </div>

          <span className="font-mono text-xs text-(--text-muted)">
            {showIncidents
              ? `${filteredFalls.length} incidents · ${trail.length} waypoints`
              : showLocationOnly
                ? `${trail.length} waypoints`
                : `${metricFilter === "vitals" ? "2" : metricFilter === "env" ? "3" : "5"} charts · ${range}h`}
          </span>
        </div>

        {/* VIEW 1: INCIDENTS & GPS ROUTE (DEFAULT) */}
        {showIncidents && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.15fr_1fr]">
            {/* FALL INCIDENTS TIMELINE */}
            <div
              ref={incidentsSectionRef}
              className="flex flex-col rounded-(--card-radius) border border-(--border-default) bg-(--surface-card) p-4 shadow-(--shadow-card)"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-(--radius-md) border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400">
                    <TbShieldCheck className="h-5 w-5" strokeWidth={1.85} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-(--text-primary)">
                      Fall Incidents Timeline
                    </h2>
                  </div>
                </div>

                {fallStats.all > 0 && (
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="rounded-sm border border-(--border-default) bg-(--surface-elevated) px-2.5 py-0.5 text-(--text-secondary)">
                      Total: <strong className="text-(--text-primary)">{fallStats.all}</strong>
                    </span>
                    {fallStats.severe > 0 && (
                      <span className="rounded-sm border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 font-bold text-rose-700 dark:text-rose-400">
                        {fallStats.severe} Severe
                      </span>
                    )}
                    {fallStats.moderate > 0 && (
                      <span className="rounded-sm border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-bold text-amber-700 dark:text-amber-400">
                        {fallStats.moderate} Moderate
                      </span>
                    )}
                  </div>
                )}
              </div>

              {actionFeedback && (
                <div
                  role="status"
                  className={`relative mb-3 flex flex-wrap items-center justify-between gap-2 overflow-hidden rounded-(--radius-md) border px-3 py-2 text-xs font-medium animate-undo-enter motion-reduce:animate-none ${
                    actionFeedback.type === "error"
                      ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                      : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  }`}
                >
                  {actionFeedback.onUndo && (
                    <div
                      aria-hidden="true"
                      className="animate-undo-drain pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-emerald-500"
                      style={{ "--undo-duration": "10s" }}
                    />
                  )}
                  <span>{actionFeedback.text}</span>
                  <div className="flex items-center gap-2">
                    {actionFeedback.onUndo && (
                      <button
                        type="button"
                        onClick={handleUndoFeedback}
                        className="inline-flex min-h-9 items-center gap-1 rounded-(--btn-radius) border border-(--border-strong) bg-(--surface-card) px-2.5 py-1 text-xs font-semibold text-(--text-primary) hover:bg-(--surface-hover) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) cursor-pointer"
                      >
                        <TbArrowBackUp className="h-3.5 w-3.5" strokeWidth={1.9} />
                        <span>Undo</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setActionFeedback(null)}
                      aria-label="Dismiss notification"
                      title="Dismiss notification"
                      className="flex h-9 w-9 items-center justify-center rounded-(--btn-radius) opacity-70 hover:bg-(--surface-hover) hover:opacity-100 cursor-pointer"
                    >
                      <TbX className="h-4 w-4" strokeWidth={1.85} />
                    </button>
                  </div>
                </div>
              )}

              {/* Filter & Search Toolbar */}
              {falls.length > 0 && (
                <div className="mb-3 flex flex-col gap-2 rounded-(--radius-lg) border border-(--border-default) bg-(--surface-elevated) p-2 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-wrap items-center gap-1">
                    {[
                      {
                        id: "all",
                        label: `All (${fallStats.all})`,
                        activeClass: "bg-(--surface-card) text-teal-700 dark:text-teal-300 border border-teal-500/35 font-bold",
                        inactiveClass: "text-(--text-secondary) hover:text-(--text-primary)",
                      },
                      {
                        id: "severe",
                        label: `Severe (${fallStats.severe})`,
                        activeClass: "bg-rose-500/20 text-rose-700 dark:text-rose-400 border border-rose-500/40 font-bold",
                        inactiveClass: "text-(--text-secondary) hover:text-rose-600 dark:hover:text-rose-400",
                      },
                      {
                        id: "moderate",
                        label: `Moderate (${fallStats.moderate})`,
                        activeClass: "bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/40 font-bold",
                        inactiveClass: "text-(--text-secondary) hover:text-amber-600 dark:hover:text-amber-400",
                      },
                      ...(fallStats.minor > 0
                        ? [
                            {
                              id: "minor",
                              label: `Minor (${fallStats.minor})`,
                              activeClass: "bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-teal-500/40 font-bold",
                              inactiveClass: "text-(--text-secondary) hover:text-teal-600 dark:hover:text-teal-300",
                            },
                          ]
                        : []),
                    ].map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        aria-pressed={fallSeverityFilter === chip.id}
                        onClick={() => {
                          setFallSeverityFilter(chip.id);
                          setCurrentPage(1);
                        }}
                        className={`min-h-8 rounded-(--btn-radius) px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) cursor-pointer ${
                          fallSeverityFilter === chip.id ? chip.activeClass : chip.inactiveClass
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}

                    <span className="mx-1 h-4 w-px bg-(--border-default)" aria-hidden="true" />

                    <button
                      type="button"
                      aria-pressed={fallWindowOnly}
                      onClick={() => {
                        setFallWindowOnly((prev) => !prev);
                        setCurrentPage(1);
                      }}
                      className={`min-h-8 rounded-(--btn-radius) px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) cursor-pointer ${
                        fallWindowOnly
                          ? "bg-(--surface-card) text-teal-700 dark:text-teal-300 border border-teal-500/35 font-bold"
                          : "text-(--text-secondary) hover:text-(--text-primary)"
                      }`}
                      title={`Show all dates or only the last ${range}h`}
                    >
                      {fallWindowOnly ? `Last ${range}h Only` : "All Time"}
                    </button>
                  </div>

                  {/* Quick Search Input */}
                  <div className="group relative flex items-center">
                    <TbSearch className="absolute left-2.5 h-3.5 w-3.5 text-(--text-muted) pointer-events-none transition-[color,transform,scale] duration-150 group-focus-within:scale-110 group-focus-within:text-teal-600 dark:group-focus-within:text-teal-400" strokeWidth={1.85} />
                    <input
                      type="text"
                      aria-label="Search fall incidents"
                      value={fallSearchQuery}
                      onChange={(e) => {
                        setFallSearchQuery(e.target.value);
                        setCurrentPage(1);
                      }}
                      placeholder="Search incidents..."
                      className="w-full lg:w-52 rounded-(--btn-radius) border border-(--border-default) bg-(--surface-card) py-1.5 pl-8 pr-8 text-xs text-(--text-primary) placeholder-(--text-muted) transition-[border-color,background-color] duration-150 focus:border-teal-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--border-focus)/50"
                    />
                    <span
                      aria-hidden="true"
                      className="tg-search-rail pointer-events-none absolute inset-x-2 bottom-0 h-[1.5px] rounded-full bg-teal-500"
                    />
                    {fallSearchQuery && (
                      <button
                        type="button"
                        aria-label="Clear incident search"
                        onClick={() => {
                          setFallSearchQuery("");
                          setCurrentPage(1);
                        }}
                        className="absolute right-0 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-(--btn-radius) text-(--text-muted) hover:text-(--text-primary) transition-colors cursor-pointer"
                      >
                        <TbX className="h-3.5 w-3.5" strokeWidth={1.85} />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {selectedFallIds.length > 0 && (
                <div
                  role="region"
                  aria-label="Bulk incident actions"
                  className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-(--radius-lg) border border-teal-500/35 bg-teal-500/10 px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-teal-800 dark:text-teal-200">
                    {selectedFallIds.length} {selectedFallIds.length === 1 ? "incident" : "incidents"} selected
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={bulkUpdating}
                      onClick={() => handleBulkUpdateStatus("resolved")}
                      className="min-h-8 rounded-(--btn-radius) bg-(--action-primary) px-2.5 py-1 text-xs font-bold text-(--text-on-action) hover:bg-(--action-primary-hover) disabled:opacity-50 cursor-pointer"
                    >
                      {bulkUpdating ? "Updating…" : "Resolve Selected"}
                    </button>
                    <button
                      type="button"
                      disabled={bulkUpdating}
                      onClick={() => handleBulkUpdateStatus("confirmed_false_alarm")}
                      className="min-h-8 rounded-(--btn-radius) border border-(--border-default) bg-(--surface-card) px-2.5 py-1 text-xs font-semibold text-(--text-secondary) hover:bg-(--surface-hover) disabled:opacity-50 cursor-pointer"
                    >
                      Mark False Alarm
                    </button>
                    <button
                      type="button"
                      disabled={bulkUpdating}
                      onClick={() => setSelectedFallIds([])}
                      className="min-h-8 rounded-(--btn-radius) px-2 py-1 text-xs text-(--text-muted) hover:text-(--text-primary) cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

              {/* Timeline Scrollable List */}
              <div className="max-h-105 flex-1 overflow-y-auto rounded-(--radius-lg) border border-(--border-default) bg-(--surface-elevated) p-4">
                {loading ? (
                  <IncidentTimelineSkeleton rows={3} />
                ) : error && falls.length === 0 ? (
                  <div className="flex h-24 flex-col items-center justify-center gap-2 text-xs text-rose-700 dark:text-rose-400">
                    <div className="flex items-center gap-2 font-medium">
                      <TbAlertTriangle className="h-4 w-4" strokeWidth={1.85} />
                      <span>Unable to verify fall history right now.</span>
                    </div>
                    <button
                      type="button"
                      onClick={refreshHistory}
                      className="rounded-(--btn-radius) border-[1.5px] border-rose-500/60 bg-transparent px-3 py-1 font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500 hover:border-rose-500 hover:text-(--text-on-action) transition-colors cursor-pointer"
                    >
                      Retry Load
                    </button>
                  </div>
                ) : falls.length === 0 ? (
                  <div className="flex h-20 flex-col items-center justify-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                    <TbCircleCheck className="h-5 w-5" strokeWidth={1.85} />
                    <span>No fall incidents recorded.</span>
                  </div>
                ) : filteredFalls.length === 0 ? (
                  <div className="flex h-24 flex-col items-center justify-center gap-2 text-xs text-(--text-muted)">
                    <p>No matching incidents.</p>
                    <button
                      type="button"
                      onClick={resetIncidentFilters}
                      className="rounded-(--btn-radius) border-[1.5px] border-(--action-primary) bg-transparent px-3 py-1 font-semibold text-(--action-primary) hover:bg-(--action-primary) hover:text-(--text-on-action) transition-colors cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {Object.entries(groupedFalls).map(([groupTitle, items]) => (
                      <div key={groupTitle} className="space-y-2">
                        {/* Time Category Header */}
                        <div className="sticky top-0 z-10 flex items-center gap-2 bg-(--surface-elevated) py-1">
                          <TbClock className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" strokeWidth={1.85} />
                          <span className="text-xs font-bold uppercase tracking-wider text-(--text-secondary)">
                            {groupTitle}
                          </span>
                          <span className="rounded-sm border border-(--border-default) bg-(--surface-card) px-2 py-0.5 font-mono text-xs text-(--text-muted)">
                            {items.length} {items.length === 1 ? "incident" : "incidents"}
                          </span>
                          <div className="flex-1 border-t border-(--border-default) opacity-50" />
                        </div>

                        {/* Timeline Node List */}
                        <div className="relative pl-5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-(--border-default) space-y-3">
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
                              "border-(--border-default) bg-(--surface-elevated) text-(--text-muted)";

                            return (
                              <div
                                key={item.key}
                                className={`relative flex flex-col gap-2 rounded-(--radius-lg) border bg-(--surface-card) p-3 text-xs shadow-xs transition sm:flex-row sm:items-center sm:justify-between ${
                                  isFocused
                                    ? "border-teal-500/50 ring-1 ring-teal-500/30"
                                    : "border-(--border-default) hover:border-teal-500/30"
                                }`}
                              >
                                {/* Dot on Spine */}
                                <span
                                  className={`absolute -left-4.25 top-4 h-2.5 w-2.5 rounded-full border-2 border-(--surface-card) ${
                                    isSevere
                                      ? "bg-rose-500"
                                      : isMinor
                                        ? "bg-teal-500"
                                        : "bg-amber-500"
                                  }`}
                                />

                                {/* Left: Time & Location */}
                                <div className="flex items-start gap-2">
                                  {fall._id && (
                                    <input
                                      type="checkbox"
                                      aria-label={`Select incident ${item.timeLabel}`}
                                      checked={selectedFallIds.includes(fall._id)}
                                      onChange={() => toggleFallSelection(fall._id)}
                                      className="mt-1 h-4 w-4 rounded border-(--border-strong) accent-teal-600 cursor-pointer"
                                    />
                                  )}
                                  <div className="flex flex-col gap-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-xs font-bold text-(--text-primary)">
                                      {item.timeLabel}
                                    </span>
                                    <span className="rounded-sm border border-(--border-default) bg-(--surface-elevated) px-1.5 py-0.5 text-xs text-(--text-muted)">
                                      {item.relativeTime}
                                    </span>
                                    <span
                                      className={`rounded-sm px-2 py-0.5 text-xs font-bold uppercase tracking-wider border ${
                                        isSevere
                                          ? "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30"
                                          : isMinor
                                            ? "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30"
                                            : "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30"
                                      }`}
                                    >
                                      {fall.severity || "Moderate"}
                                    </span>
                                    <span
                                      className={`rounded-sm border px-2 py-0.5 text-xs font-semibold capitalize ${statusClass}`}
                                    >
                                      {item.statusLabel}
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2 text-xs text-(--text-secondary)">
                                    <span className="inline-flex items-center gap-1 font-mono text-xs">
                                      <TbMapPin className="h-3 w-3 text-teal-600 dark:text-teal-400" strokeWidth={1.85} />
                                      {item.coordText}
                                    </span>
                                    {isValidCoordinate(fall.totalAcceleration) && (
                                      <span className="rounded-sm border border-(--border-default) bg-(--surface-elevated) px-2 py-0.5 font-mono text-xs text-(--text-secondary)">
                                        Impact: <strong>{Number(fall.totalAcceleration).toFixed(1)}g</strong>
                                      </span>
                                    )}
                                    {isValidCoordinate(fall.tiltAngle) && (
                                      <span className="rounded-sm border border-(--border-default) bg-(--surface-elevated) px-2 py-0.5 font-mono text-xs text-(--text-secondary)">
                                        Tilt: <strong>{Number(fall.tiltAngle).toFixed(0)}°</strong>
                                      </span>
                                    )}
                                  </div>
                                  </div>
                                </div>

                                {/* Right: Action Controls */}
                                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                                  {item.hasValidLocation && (
                                    <button
                                      type="button"
                                      onClick={() => handleLocateFall(fall)}
                                      className="inline-flex min-h-8 items-center gap-1 rounded-(--btn-radius) border border-transparent bg-transparent px-2.5 py-1 text-xs font-semibold text-(--text-secondary) transition-colors hover:bg-(--surface-hover) hover:text-(--text-primary) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) cursor-pointer"
                                      title="Show on map"
                                    >
                                      <TbNavigation className="h-3 w-3" strokeWidth={1.85} />
                                      <span>Locate</span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => handleOpenTriage(fall)}
                                    className="inline-flex min-h-8 items-center gap-1 rounded-(--btn-radius) border-[1.5px] border-teal-600 dark:border-teal-400 bg-transparent px-2.5 py-1 text-xs font-semibold text-teal-700 dark:text-teal-400 transition-colors hover:bg-teal-600 dark:hover:bg-teal-400 hover:text-(--text-on-action) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) cursor-pointer"
                                    title="Open triage details"
                                  >
                                    <TbGauge className="h-3 w-3" strokeWidth={1.85} />
                                    <span>Triage</span>
                                  </button>

                                  {fall._id && isActionableStatus && (
                                    <>
                                      <button
                                        type="button"
                                        disabled={isUpdating}
                                        onClick={() => handleUpdateFallStatus(fall, "confirmed_false_alarm")}
                                        className="min-h-8 rounded-(--btn-radius) border border-transparent bg-transparent px-2.5 py-1 text-xs font-medium text-(--text-muted) transition-colors hover:bg-(--surface-hover) hover:text-(--text-primary) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) disabled:opacity-50 cursor-pointer"
                                      >
                                        False Alarm
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isUpdating}
                                        onClick={() => handleUpdateFallStatus(fall, "resolved")}
                                        className="min-h-8 rounded-(--btn-radius) border-[1.5px] border-(--action-primary) bg-(--action-primary) px-3 py-1 text-xs font-bold text-(--text-on-action) transition-colors hover:bg-(--action-primary-hover) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) disabled:opacity-50 cursor-pointer"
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
                <div className="mt-3 flex flex-col gap-2 border-t border-(--border-default) pt-3 text-xs sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2 text-(--text-secondary)">
                    <span>
                      <strong className="text-(--text-primary)">{startIndex}–{endIndex}</strong> of{" "}
                      <strong className="text-(--text-primary)">{filteredFalls.length}</strong>
                    </span>

                    {pageTimelineSpan && (
                      <div className="flex items-center gap-2 rounded-sm border border-teal-500/25 bg-teal-500/10 px-2 py-0.5 text-xs font-medium text-teal-700 dark:text-teal-400">
                        <TbClock className="h-3 w-3" strokeWidth={1.85} />
                        <span>{pageTimelineSpan}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <div className="flex items-center gap-2 text-(--text-muted)">
                      <span className="text-xs">Show:</span>
                      <div className="flex rounded-(--btn-radius) border border-(--border-default) bg-(--surface-elevated) p-0.5">
                        {[10, 20, 50].map((size) => (
                          <button
                            key={size}
                            type="button"
                            aria-pressed={pageSize === size}
                            onClick={() => {
                              setPageSize(size);
                              setCurrentPage(1);
                            }}
                            className={`min-h-7 rounded-xs px-2 py-0.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) cursor-pointer ${
                              pageSize === size
                                ? "bg-(--surface-card) text-teal-700 dark:text-teal-300 border border-teal-500/30"
                                : "text-(--text-secondary) hover:text-(--text-primary)"
                            }`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Previous incidents page"
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={safeCurrentPage <= 1}
                        className="flex h-9 items-center gap-1 rounded-(--btn-radius) border border-transparent bg-transparent px-3 text-xs font-semibold text-(--text-secondary) transition-colors hover:bg-(--surface-hover) hover:text-(--text-primary) disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
                      >
                        <TbChevronLeft className="h-3.5 w-3.5" strokeWidth={1.85} />
                        <span>Prev</span>
                      </button>

                      <span className="px-2 font-mono text-xs text-(--text-secondary)">
                        Page <strong className="text-(--text-primary)">{safeCurrentPage}</strong> of{" "}
                        <strong className="text-(--text-primary)">{totalPages}</strong>
                      </span>

                      <button
                        type="button"
                        aria-label="Next incidents page"
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        disabled={safeCurrentPage >= totalPages}
                        className="flex h-9 items-center gap-1 rounded-(--btn-radius) border border-transparent bg-transparent px-3 text-xs font-semibold text-(--text-secondary) transition-colors hover:bg-(--surface-hover) hover:text-(--text-primary) disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
                      >
                        <span>Next</span>
                        <TbChevronRight className="h-3.5 w-3.5" strokeWidth={1.85} />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* GPS ROUTE MAP SIDE BY SIDE */}
            {renderMapCard(false)}
          </div>
        )}

        {/* VIEW 2: FULL-WIDTH LOCATION DATA & TRAIL MAP */}
        {showLocationOnly && renderMapCard(true)}

        {/* VIEW 3: TELEMETRY TREND CHARTS */}
        {showCharts && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {CHART_FILTERS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={metricFilter === tab.id}
                  onClick={() => handleMetricFilterChange(tab.id)}
                  className={`min-h-10 sm:min-h-8 rounded-(--btn-radius) border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) cursor-pointer ${
                    metricFilter === tab.id
                      ? "border-teal-500/35 bg-(--surface-elevated) text-teal-700 dark:text-teal-300 font-bold"
                      : "border-transparent text-(--text-secondary) hover:bg-(--surface-hover) hover:text-(--text-primary)"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {loading && (
              <div
                role="status"
                className="mb-3 flex items-center gap-2 rounded-md border border-(--border-default) bg-(--surface-elevated) px-3 py-1.5 font-mono text-xs text-(--text-secondary)"
              >
                <span className="h-2 w-2 rounded-full bg-teal-600 dark:bg-teal-400" />
                <span>Syncing {range}h data…</span>
              </div>
            )}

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
          </div>
        )}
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
