import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  TbArrowLeft,
  TbClock,
  TbGauge,
  TbMountain,
} from "react-icons/tb";
import AppLayout from "../components/app/AppLayout";
import ActivitySummary from "../components/ActivitySummary";
import ChartCard from "../components/charts/ChartCard";
import { ActivitySummarySkeleton } from "../components/common/Skeleton";
import Breadcrumb from "../components/common/Breadcrumb";
import ErrorMessage from "../components/common/ErrorMessage";
import { useDevices } from "../context/DeviceContext";
import { useDashboardData } from "../hooks/useDashboardData";

function formatPace(distanceKm, durationMs) {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0.05 || !durationMs || durationMs <= 0) {
    return "--";
  }
  const minutesPerKm = durationMs / 60000 / distanceKm;
  if (!Number.isFinite(minutesPerKm) || minutesPerKm > 99) return "--";
  const mins = Math.floor(minutesPerKm);
  const secs = Math.round((minutesPerKm - mins) * 60);
  return `${mins}:${String(secs === 60 ? 0 : secs).padStart(2, "0")}`;
}

function formatSpeed(distanceKm, durationMs) {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0 || !durationMs || durationMs <= 0) {
    return "--";
  }
  const kmh = distanceKm / (durationMs / 3600000);
  return Number.isFinite(kmh) ? kmh.toFixed(1) : "--";
}

/**
 * Trail Activity view (/activity) showing movement, pace, elevation progression,
 * without duplicating live vitals or the History route map.
 */
export default function Activity() {
  const { selectedDeviceId, selectedDevice } = useDevices();
  const { activity, calories, trail, loading, error, refreshDashboard } = useDashboardData(selectedDeviceId);

  const trailDetails = useMemo(() => {
    const altitudes = (Array.isArray(trail) ? trail : [])
      .map((p) => Number(p.altitude))
      .filter(Number.isFinite);

    return {
      waypointCount: Array.isArray(trail) ? trail.length : 0,
      minAlt: altitudes.length > 0 ? Math.min(...altitudes) : null,
      maxAlt: altitudes.length > 0 ? Math.max(...altitudes) : null,
    };
  }, [trail]);

  const avgSpeed = formatSpeed(activity.distance, activity.durationMs);
  const avgPace = formatPace(activity.distance, activity.durationMs);

  return (
    <AppLayout>
      <div className="flex flex-1 flex-col gap-[var(--page-section-gap)]">
        <Breadcrumb
          items={[
            { label: "Dashboard", to: "/dashboard" },
            { label: "Activity" },
          ]}
        />
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-[var(--tracking-24)] text-[var(--color-text)]">
              Trail Activity
            </h1>
            <p className="mt-0.5 text-sm text-[var(--color-text-secondary)] font-medium">
              {selectedDevice
                ? `${selectedDevice.deviceName || selectedDevice.name || "TrailGuard Wearable"} · Movement, pace, and elevation progression.`
                : "No device selected · Pair your wearable in Settings."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 py-2 text-xs font-semibold text-[var(--color-text)] transition-colors hover:bg-[var(--surface-hover)]"
            >
              <TbArrowLeft className="h-3.5 w-3.5" strokeWidth={1.85} />
              <span>Dashboard</span>
            </Link>

            <Link
              to="/history"
              className="inline-flex items-center gap-2 rounded-[var(--btn-radius)] border border-[var(--action-primary)] bg-[var(--action-primary)] px-3 py-2 text-xs font-semibold text-[var(--text-on-action)] transition-colors hover:bg-[var(--action-primary-hover)]"
            >
              <TbClock className="h-3.5 w-3.5" strokeWidth={1.85} />
              <span>Incident History</span>
            </Link>
          </div>
        </header>

        {error && (
          <ErrorMessage
            title="Trail activity unavailable"
            message={error}
            onRetry={refreshDashboard}
            retrying={loading}
          />
        )}

        {loading ? (
          <ActivitySummarySkeleton />
        ) : (
          <ActivitySummary
            distance={activity.distance}
            duration={activity.duration}
            elevationGain={activity.elevationGain}
            calories={calories}
            distancePoints={activity.distancePoints}
            durationPoints={activity.durationPoints}
            elevationPoints={activity.elevationPoints}
            caloriePoints={activity.caloriePoints}
          />
        )}

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-3)]">
          <div className="rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                Pace & Speed
              </span>
              <TbGauge className="h-4 w-4 text-teal-600 dark:text-teal-400" strokeWidth={1.85} />
            </div>
            <div className="mt-2 flex items-baseline gap-3 font-mono">
              <span className="text-2xl font-black tabular-nums text-[var(--color-text)]">
                {avgSpeed} <span className="text-xs font-medium text-[var(--color-text-secondary)]">km/h</span>
              </span>
              <span className="text-xs text-[var(--color-text-muted)]">·</span>
              <span className="text-sm font-bold tabular-nums text-[var(--color-text)]">
                {avgPace} <span className="text-xs font-medium text-[var(--color-text-secondary)]">/km</span>
              </span>
            </div>
          </div>

          <div className="rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                Elevation & Waypoints
              </span>
              <TbMountain className="h-4 w-4 text-emerald-500" strokeWidth={1.85} />
            </div>
            <div className="mt-2 flex items-baseline gap-3 font-mono">
              <span className="text-2xl font-black tabular-nums text-[var(--color-text)]">
                {trailDetails.minAlt != null && trailDetails.maxAlt != null
                  ? `${Math.round(trailDetails.minAlt)}–${Math.round(trailDetails.maxAlt)} m`
                  : "--"}
              </span>
              <span className="text-xs text-[var(--color-text-muted)]">·</span>
              <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                {trailDetails.waypointCount} GPS points
              </span>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-[var(--page-section-gap)]">
          <ChartCard
            title="Distance Progression"
            points={activity.distancePoints}
            color="oklch(0.72 0.16 175)"
            unit="km"
          />
          <ChartCard
            title="Cumulative Elevation Gain"
            points={activity.elevationPoints}
            color="oklch(0.72 0.18 155)"
            unit="m"
          />
        </section>
      </div>
    </AppLayout>
  );
}
