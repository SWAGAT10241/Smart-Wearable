import { useMemo, useState } from "react";
import { TbArrowRight, TbWalk } from "react-icons/tb";
import AppLayout from "../components/app/AppLayout";
import DashboardHeader from "../components/dashboard/DashboardHeader";
import QuickStatsGrid from "../components/dashboard/QuickStatsGrid";
import SensorDetailModal from "../components/dashboard/SensorDetailModal";
import ActivityDetailModal from "../components/dashboard/ActivityDetailModal";
import {
  QuickStatsGridSkeleton,
  LiveMapSkeleton,
  RecentEventsSkeleton,
  ActivityStripSkeleton,
} from "../components/common/Skeleton";
import ErrorMessage from "../components/common/ErrorMessage";
import LiveLocationCard from "../components/dashboard/LiveLocationCard";
import RecentEventsCard from "../components/dashboard/RecentEventsCard";
import { SENSOR_STYLES } from "../components/StatCard";

import {
  HeartIcon,
  DropletIcon,
  ThermometerIcon,
  HumidityIcon,
  PressureIcon,
} from "../components/icons";

import { useAuth } from "../context/AuthContext";
import { useDevices } from "../context/DeviceContext";
import { useDashboardData } from "../hooks/useDashboardData";

export default function Dashboard() {
  const { user } = useAuth();
  const { selectedDeviceId, selectedDevice, devices = [] } = useDevices();
  const [activeSensorIndex, setActiveSensorIndex] = useState(null);
  const [isActivityOpen, setIsActivityOpen] = useState(false);
  const [upgradeNoticeDismissed, setUpgradeNoticeDismissed] = useState(() => {
    try {
      return localStorage.getItem("trailguard_dashboard_upgrade_v2") === "dismissed";
    } catch {
      return true;
    }
  });

  const dismissUpgradeNotice = () => {
    setUpgradeNoticeDismissed(true);
    try {
      localStorage.setItem("trailguard_dashboard_upgrade_v2", "dismissed");
    } catch {
      // Ignore storage errors
    }
  };

  const {
    hr,
    env,
    loc,
    hasLocation,
    activity,
    calories,
    recentFalls,
    trail,
    vitalsHistory,
    environmentHistory,
    vitalStats,
    environmentStats,
    heartRateStats,
    spo2Stats,
    temperatureStats,
    humidityStats,
    pressureStats,
    heartRateTimestamp,
    environmentTimestamp,
    locationUpdatedText,
    notifications,
    lastSeen,
    loading,
    error,
    refreshDashboard,
  } = useDashboardData(selectedDeviceId);

  // Dynamic physiological & environmental status evaluators
  const getHeartRateStatus = (rate) => {
    if (rate == null || rate === "--") return undefined;
    const n = Number(rate);
    if (n > 120) return "Alert";
    if (n > 100) return "High";
    if (n < 50) return "Alert";
    if (n < 60) return "Low";
    return "Live";
  };

  const getOxygenStatus = (spo2) => {
    if (spo2 == null || spo2 === "--") return undefined;
    const n = Number(spo2);
    if (n >= 95) return "Optimal";
    if (n >= 90) return "Warning";
    return "Low";
  };

  const getTemperatureStatus = (temp) => {
    if (temp == null || temp === "--") return undefined;
    const n = Number(temp);
    if (n > 34) return "High";
    if (n > 26) return "Mild";
    if (n < 18) return "Cold";
    return "Normal";
  };

  const getHumidityStatus = (hum) => {
    if (hum == null || hum === "--") return undefined;
    const n = Number(hum);
    if (n > 65) return "Humid";
    if (n < 30) return "Dry";
    return "Normal";
  };

  const getPressureStatus = (pres) => {
    if (pres == null || pres === "--") return undefined;
    const n = Number(pres);
    if (n < 1000) return "Low";
    if (n > 1025) return "High";
    return "Normal";
  };

  // Configuration for 5 quick metric stat cards
  const stats = useMemo(
    () => [
      {
        color: SENSOR_STYLES.heart.color,
        darkColor: SENSOR_STYLES.heart.darkColor,
        icon: <HeartIcon color="var(--action-destructive)" />,
        iconType: "heart",
        label: "HEART RATE",
        value: hr?.heartRate ?? "--",
        unit: "bpm",
        status: getHeartRateStatus(hr?.heartRate),
        statusColor: "var(--status-optimal)",
        variant: "ppg",
        signal: vitalsHistory
          .map((item) => item.heartRate)
          .filter((value) => value != null),
        normalRange: "Normal Range: 60 - 100 bpm",
        updatedAt: heartRateTimestamp,
        miniStats: [
          [
            "Resting",
            heartRateStats.min != null
              ? Math.round(heartRateStats.min)
              : (vitalStats?.minHeartRate ?? "--"),
          ],
          [
            "Avg 1h",
            heartRateStats.average != null
              ? Math.round(heartRateStats.average)
              : (vitalStats?.averageHeartRate ?? "--"),
          ],
          [
            "Peak",
            heartRateStats.max != null
              ? Math.round(heartRateStats.max)
              : (vitalStats?.maxHeartRate ?? "--"),
          ],
        ],
      },
      {
        color: SENSOR_STYLES.oxygen.color,
        darkColor: SENSOR_STYLES.oxygen.darkColor,
        icon: <DropletIcon />,
        iconType: "oxygen",
        label: "BLOOD OXYGEN",
        value: hr?.spo2 ?? "--",
        unit: "% SpO₂",
        status: getOxygenStatus(hr?.spo2),
        statusColor: "var(--status-optimal)",
        variant: "gauge",
        gaugePct: hr?.spo2 ?? 0,
        normalRange: "Normal Range: 95% - 100%",
        updatedAt: heartRateTimestamp,
        miniStats: [
          ["Min", spo2Stats.min != null ? `${spo2Stats.min.toFixed(0)}%` : "--"],
          [
            "Avg",
            spo2Stats.average != null ? `${spo2Stats.average.toFixed(1)}%` : "--",
          ],
          ["Max", spo2Stats.max != null ? `${spo2Stats.max.toFixed(0)}%` : "--"],
        ],
      },
      {
        color: SENSOR_STYLES.temperature.color,
        darkColor: SENSOR_STYLES.temperature.darkColor,
        icon: <ThermometerIcon />,
        iconType: "temperature",
        label: "TEMPERATURE",
        value: env?.temperature != null ? Number(env.temperature).toFixed(1) : "--",
        unit: "°C",
        status: getTemperatureStatus(env?.temperature),
        statusColor: "var(--status-warning)",
        variant: "tempGauge",
        gaugePct:
          env?.temperature != null
            ? Math.min(
                100,
                Math.max(0, ((Number(env.temperature) - 10) / 30) * 100),
              )
            : 0,
        normalRange: "Comfort Range: 18°C - 26°C",
        updatedAt: environmentTimestamp,
        miniStats: [
          [
            "Low",
            temperatureStats.min != null
              ? `${temperatureStats.min.toFixed(1)}°`
              : environmentStats?.minTemperature != null
                ? `${Number(environmentStats.minTemperature).toFixed(1)}°`
                : "--",
          ],
          [
            "Now",
            env?.temperature != null
              ? `${Number(env.temperature).toFixed(1)}°`
              : "--",
          ],
          [
            "High",
            temperatureStats.max != null
              ? `${temperatureStats.max.toFixed(1)}°`
              : environmentStats?.maxTemperature != null
                ? `${Number(environmentStats.maxTemperature).toFixed(1)}°`
                : "--",
          ],
        ],
      },
      {
        color: SENSOR_STYLES.humidity.color,
        darkColor: SENSOR_STYLES.humidity.darkColor,
        icon: <HumidityIcon />,
        iconType: "humidity",
        label: "HUMIDITY",
        value: env?.humidity != null ? Number(env.humidity).toFixed(1) : "--",
        unit: "%",
        status: getHumidityStatus(env?.humidity),
        statusColor: "var(--status-optimal)",
        variant: "bars",
        signal: environmentHistory
          .map((item) => item.humidity)
          .filter((value) => value != null),
        normalRange: "Comfort Range: 30% - 60%",
        updatedAt: environmentTimestamp,
        miniStats: [
          [
            "Low",
            humidityStats.min != null ? `${humidityStats.min.toFixed(1)}%` : "--",
          ],
          [
            "Avg",
            humidityStats.average != null
              ? `${humidityStats.average.toFixed(1)}%`
              : "--",
          ],
          [
            "High",
            humidityStats.max != null ? `${humidityStats.max.toFixed(1)}%` : "--",
          ],
        ],
      },
      {
        color: SENSOR_STYLES.pressure.color,
        darkColor: SENSOR_STYLES.pressure.darkColor,
        icon: <PressureIcon />,
        iconType: "pressure",
        label: "PRESSURE",
        value: env?.pressure != null ? Number(env.pressure).toFixed(1) : "--",
        unit: "hPa",
        status: getPressureStatus(env?.pressure),
        statusColor: "var(--status-info)",
        variant: "pressure",
        signal: environmentHistory
          .map((item) => item.pressure)
          .filter((value) => value != null),
        normalRange: "Normal Range: 1000 - 1025 hPa",
        updatedAt: environmentTimestamp,
        miniStats: [
          [
            "Low",
            pressureStats.min != null ? pressureStats.min.toFixed(1) : "--",
          ],
          [
            "Avg",
            pressureStats.average != null
              ? pressureStats.average.toFixed(1)
              : "--",
          ],
          [
            "High",
            pressureStats.max != null ? pressureStats.max.toFixed(1) : "--",
          ],
        ],
      },
    ],
    [
      hr,
      env,
      vitalsHistory,
      environmentHistory,
      vitalStats,
      environmentStats,
      heartRateStats,
      spo2Stats,
      temperatureStats,
      humidityStats,
      pressureStats,
      heartRateTimestamp,
      environmentTimestamp,
    ],
  );

  return (
    <AppLayout>
      <div className="flex min-h-0 flex-1 flex-col gap-[var(--page-section-gap)]">
        {/* Header */}
        <DashboardHeader
          user={user}
          devices={devices}
          selectedDevice={selectedDevice}
          lastSeen={
            lastSeen ||
            heartRateTimestamp ||
            environmentTimestamp ||
            loc?.timestamp ||
            null
          }
          notifications={[
            ...(upgradeNoticeDismissed
              ? []
              : [
                  {
                    id: "dashboard-upgrade-v2",
                    title: "Dashboard Upgraded",
                    message:
                      "Live BLE/Cloud status, collapsible Readiness menu, and faster telemetry view are now active.",
                    type: "info",
                    timestamp: new Date().toISOString(),
                  },
                ]),
            ...notifications,
          ]}
        />

        {!upgradeNoticeDismissed && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-[var(--card-radius)] border border-teal-500/30 bg-teal-500/10 px-4 py-2 text-xs text-[var(--color-text)]"
          >
            <span>
              <strong>Dashboard upgraded:</strong> Real-time connection status (BLE/Cloud/Offline) and the collapsible{" "}
              <strong>Readiness</strong> dropdown are now live in the header.
            </span>
            <button
              type="button"
              onClick={dismissUpgradeNotice}
              className="shrink-0 rounded-[var(--btn-radius)] border border-teal-500/40 px-2.5 py-1 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-500/15 cursor-pointer"
            >
              Got it
            </button>
          </div>
        )}

        {error && (
          <ErrorMessage
            title="Telemetry sync unavailable"
            message={error}
            onRetry={refreshDashboard}
            retrying={loading}
          />
        )}

        {/* High Priority: Live Field Location & Incident Monitor */}
        {loading ? (
          <section className="grid min-h-0 flex-1 gap-[var(--page-section-gap)] xl:grid-cols-[1.45fr_minmax(var(--dash-events-col-min-width),0.8fr)]">
            <div data-tour="live-map">
              <LiveMapSkeleton />
            </div>
            <div data-tour="recent-events">
              <RecentEventsSkeleton />
            </div>
          </section>
        ) : (
          <section className="grid min-h-0 flex-1 gap-[var(--page-section-gap)] xl:grid-cols-[1.45fr_minmax(var(--dash-events-col-min-width),0.8fr)]">
            <LiveLocationCard
              loc={loc}
              trail={trail}
              hasLocation={hasLocation}
              locationUpdatedText={locationUpdatedText}
            />

            <RecentEventsCard recentFalls={recentFalls} />
          </section>
        )}

        {/* Medium Priority: Compact Vitals & Environment Strip (Click card for chart & history) */}
        <div data-tour="vitals-grid">
          {loading ? (
            <QuickStatsGridSkeleton count={5} />
          ) : (
            <QuickStatsGrid
              stats={stats}
              compact
              onInspect={(idx) => setActiveSensorIndex(idx)}
            />
          )}
        </div>

        {/* Low Priority: Slim Click-to-Open Activity Summary Strip */}
        <section className="shrink-0">
          {loading ? (
            <ActivityStripSkeleton />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--surface-card)] px-4 py-3 shadow-[var(--shadow-card)]">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-mono">
                <span className="inline-flex items-center gap-2 font-bold text-[var(--color-text)]">
                  <TbWalk className="h-4 w-4 text-teal-500 shrink-0" strokeWidth={1.85} />
                  Today&apos;s Activity
                </span>
                <span className="text-[var(--color-text-secondary)]">
                  Distance:{" "}
                  <strong className="text-[var(--color-text)] tabular-nums">
                    {activity.distance != null ? `${Number(activity.distance).toFixed(1)} km` : "--"}
                  </strong>
                </span>
                <span className="text-[var(--color-text-secondary)]">
                  Duration:{" "}
                  <strong className="text-[var(--color-text)] tabular-nums">
                    {activity.duration ?? "--"}
                  </strong>
                </span>
                <span className="hidden sm:inline text-[var(--color-text-secondary)]">
                  Elevation:{" "}
                  <strong className="text-[var(--color-text)] tabular-nums">
                    {activity.elevationGain != null ? `${Math.round(activity.elevationGain)} m` : "--"}
                  </strong>
                </span>
                <span className="hidden md:inline text-[var(--color-text-secondary)]">
                  Calories:{" "}
                  <strong className="text-[var(--color-text)] tabular-nums">
                    {calories != null ? `${Math.round(calories)} kcal` : "--"}
                  </strong>
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsActivityOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] transition-colors hover:border-[var(--color-text)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <span>Activity Details</span>
                <TbArrowRight className="h-3.5 w-3.5" strokeWidth={1.85} />
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Focused Sensor Inspector Modal */}
      <SensorDetailModal
        sensors={stats}
        activeIndex={activeSensorIndex}
        onSelectIndex={setActiveSensorIndex}
        onClose={() => setActiveSensorIndex(null)}
      />

      {/* Focused Trail Activity Modal */}
      <ActivityDetailModal
        isOpen={isActivityOpen}
        onClose={() => setIsActivityOpen(false)}
        activity={activity}
        calories={calories}
        trail={trail}
      />
    </AppLayout>
  );
}
