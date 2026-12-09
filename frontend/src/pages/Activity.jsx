import { Link } from "react-router-dom";
import { TbArrowLeft, TbClock } from "react-icons/tb";
import AppLayout from "../components/app/AppLayout";
import ActivitySummary from "../components/ActivitySummary";
import { ActivitySummarySkeleton } from "../components/common/Skeleton";
import { useDevices } from "../context/DeviceContext";
import { useDashboardData } from "../hooks/useDashboardData";

/**
 * Dedicated Trail Activity route (/activity) housing lower-priority
 * daily fitness metrics (distance, duration, elevation gain, calories).
 */
export default function Activity() {
  const { selectedDeviceId, selectedDevice } = useDevices();
  const { activity, calories, loading } = useDashboardData(selectedDeviceId);

  return (
    <AppLayout>
      <div className="flex flex-1 flex-col gap-[var(--page-section-gap)]">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[var(--color-text)]">
              Trail Activity
            </h1>
            <p className="mt-0.5 text-sm text-[var(--color-text-secondary)] font-medium">
              {selectedDevice
                ? `${selectedDevice.deviceName || selectedDevice.name || "TrailGuard Wearable"} · Daily distance, elevation, and energy metrics.`
                : "No device selected · Pair your wearable in Settings."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 py-2 text-xs font-semibold text-[var(--color-text)] transition-colors hover:bg-[var(--surface-hover)]"
            >
              <TbArrowLeft className="h-3.5 w-3.5" strokeWidth={1.85} />
              <span>Dashboard</span>
            </Link>

            <Link
              to="/history"
              className="inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--action-primary)] bg-[var(--action-primary)] px-3 py-2 text-xs font-semibold text-[var(--text-on-action)] transition-colors hover:bg-[var(--action-primary-hover)]"
            >
              <TbClock className="h-3.5 w-3.5" strokeWidth={1.85} />
              <span>Incident History</span>
            </Link>
          </div>
        </header>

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
      </div>
    </AppLayout>
  );
}
