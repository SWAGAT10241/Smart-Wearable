import { Link } from "react-router-dom";
import { TbCompass, TbSearch } from "react-icons/tb";
import NotificationBell from "../app/NotificationBell";
import ReadinessMenu from "./ReadinessMenu";
import useUpdatedTime from "../../hooks/useUpdatedTime";
import { useLiveData } from "../../context/LiveDataContext";
import { triggerOnboardingTour } from "../../lib/onboardingTour";

const STALE_TELEMETRY_MS = 5 * 60 * 1000;

function resolveConnectionStatus({
  selectedDevice,
  connected,
  bleConnected,
  activeFall,
  lastSeen,
  lastSeenText,
}) {
  if (activeFall) {
    return {
      label: "ACTIVE ALERT",
      syncText: "Emergency triage active",
      badgeClass: "border-rose-500/40 bg-rose-500/15 text-rose-600 dark:text-rose-400",
      dotClass: "bg-rose-500",
    };
  }

  if (!selectedDevice) {
    return {
      label: "NO DEVICE",
      syncText: "Pair wearable in Settings",
      badgeClass: "border-[var(--status-warning)]/35 bg-[var(--status-warning)]/10 text-[var(--status-warning)]",
      dotClass: "bg-[var(--status-warning)]",
    };
  }

  const lastSeenMs = lastSeen ? new Date(lastSeen).getTime() : 0;
  const isFresh = Number.isFinite(lastSeenMs) && lastSeenMs > 0 && Date.now() - lastSeenMs < STALE_TELEMETRY_MS;
  const cleanSyncText = lastSeenText && lastSeenText !== "Waiting for data" ? lastSeenText : null;

  if (bleConnected) {
    return {
      label: "LIVE · BLE",
      syncText: cleanSyncText ? `Updated ${cleanSyncText}` : "Direct wearable link",
      badgeClass: "border-[var(--status-optimal)]/30 bg-[var(--status-optimal)]/10 text-[var(--status-optimal)]",
      dotClass: "bg-[var(--status-optimal)]",
    };
  }

  if (connected && isFresh) {
    return {
      label: "LIVE · CLOUD",
      syncText: cleanSyncText ? `Updated ${cleanSyncText}` : "Live stream active",
      badgeClass: "border-[var(--status-optimal)]/30 bg-[var(--status-optimal)]/10 text-[var(--status-optimal)]",
      dotClass: "bg-[var(--status-optimal)]",
    };
  }

  return {
    label: "OFFLINE",
    syncText: cleanSyncText ? `Last seen ${cleanSyncText}` : "No telemetry yet",
    badgeClass: "border-[var(--status-warning)]/35 bg-[var(--status-warning)]/10 text-[var(--status-warning)]",
    dotClass: "bg-[var(--status-warning)]",
  };
}

export default function DashboardHeader({
  user,
  devices = [],
  selectedDevice,
  lastSeen,
  notifications = [],
}) {
  const liveData = useLiveData({ optional: true }) || {};
  const effectiveLastSeen = lastSeen || liveData.lastSeen || selectedDevice?.lastSeen;
  const lastSeenText = useUpdatedTime(effectiveLastSeen);

  const status = resolveConnectionStatus({
    selectedDevice,
    connected: Boolean(liveData.connected),
    bleConnected: Boolean(liveData.bleConnected),
    activeFall: liveData.activeFall,
    lastSeen: effectiveLastSeen,
    lastSeenText,
  });

  const openGlobalSearch = () => {
    window.dispatchEvent(new CustomEvent("trailguard:open-search"));
  };

  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-[var(--space-3)] px-[var(--dash-header-padding-x)]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-[var(--space-2-5)]">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-[var(--tracking-21)] sm:tracking-[var(--tracking-24)] text-[var(--color-text)]">
            Safety Overview
          </h1>

          <div className="flex items-center gap-[var(--dash-status-group-gap)]">
            <div
              className={`inline-flex whitespace-nowrap items-center gap-[var(--space-1-5)] rounded-full border px-[var(--dash-badge-padding-x)] py-[var(--dash-badge-padding-y)] text-[var(--dash-badge-text-size)] font-bold tracking-wider ${status.badgeClass}`}
            >
              <span
                className={`inline-flex h-[var(--dash-status-dot-size)] w-[var(--dash-status-dot-size)] shrink-0 rounded-full ${status.dotClass}`}
              />
              <span>{status.label}</span>
            </div>

            <span className="hidden sm:inline-flex items-center text-[var(--font-size-sm-alt)] font-mono text-[var(--color-text-secondary)]">
              {status.syncText}
            </span>
          </div>
        </div>

        <p className="mt-[var(--space-0-5)] text-sm text-[var(--color-text-secondary)] font-medium">
          {selectedDevice ? (
            selectedDevice.deviceName ||
            selectedDevice.name ||
            selectedDevice.deviceId ||
            "Paired device"
          ) : (
            <>
              No device selected —{" "}
              <Link
                to="/settings?tab=wearables"
                className="font-semibold text-teal-700 dark:text-teal-400 underline underline-offset-2 hover:opacity-80"
              >
                Pair wearable
              </Link>
            </>
          )}
        </p>
      </div>

      <div
        data-tour="command-search"
        className="flex shrink-0 items-center gap-[var(--space-2)]"
      >
        {/* Compact Header Search Trigger (opens single global SearchModal in Sidebar) */}
        <button
          type="button"
          onClick={openGlobalSearch}
          title="Search incidents, actions, navigation (⌘K)"
          aria-label="Search incidents, actions, and navigation"
          className="group inline-flex h-10 w-10 items-center justify-center gap-2 rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] text-sm font-medium text-[var(--color-text-secondary)] transition-[color,background-color,border-color,transform,scale] duration-120 active:scale-x-[1.03] active:scale-y-[0.96] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 cursor-pointer md:h-auto md:w-auto md:px-3 md:py-1.5"
        >
          <TbSearch className="h-4 w-4 md:h-3.5 md:w-3.5 text-teal-600 dark:text-teal-400 shrink-0 transition-[transform,scale] duration-150 group-hover:scale-105" strokeWidth={1.85} />
          <span className="hidden md:inline">Search…</span>
          <kbd className="hidden md:inline ml-1 rounded-[var(--radius-xs)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-1.5 py-0.5 font-mono text-xs font-semibold text-[var(--color-text-muted)]">
            ⌘K
          </kbd>
        </button>

        {/* Guide button only on mobile/tablet where desktop Sidebar footer is hidden */}
        <button
          type="button"
          onClick={() => triggerOnboardingTour("manual")}
          title="Interactive Dashboard Control Guide"
          aria-label="Start Guided Control Tour"
          className="inline-flex h-10 items-center gap-1.5 rounded-[var(--btn-radius)] border border-transparent bg-transparent px-3 text-xs font-semibold text-[var(--color-text-secondary)] transition-colors duration-120 hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 cursor-pointer group lg:hidden"
        >
          <TbCompass className="h-4 w-4 text-teal-500 shrink-0" strokeWidth={1.85} />
          <span className="hidden sm:inline">Guide</span>
        </button>

        <ReadinessMenu
          user={user}
          devices={devices}
          selectedDevice={selectedDevice}
          lastSeen={effectiveLastSeen}
        />

        <NotificationBell notifications={notifications} />
      </div>
    </header>
  );
}
