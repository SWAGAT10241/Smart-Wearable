import { TbCompass, TbSearch } from "react-icons/tb";
import NotificationBell from "../app/NotificationBell";
import useUpdatedTime from "../../hooks/useUpdatedTime";
import { triggerOnboardingTour } from "../../lib/onboardingTour";

export default function DashboardHeader({
  selectedDevice,
  lastSeen,
  notifications = [],
}) {
  const isArmed = Boolean(selectedDevice);
  const effectiveLastSeen = lastSeen || selectedDevice?.lastSeen;
  const lastSeenText = useUpdatedTime(effectiveLastSeen);

  const openGlobalSearch = () => {
    window.dispatchEvent(new CustomEvent("trailguard:open-search"));
  };

  return (
    <header className="flex shrink-0 items-center justify-between gap-[var(--space-4)] px-[var(--dash-header-padding-x)]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-[var(--space-3)]">
          <h1 className="truncate text-2xl font-extrabold tracking-[-0.03em] text-[var(--color-text)]">
            Mission Operations Overview
          </h1>

          <div className="flex items-center gap-[var(--dash-status-group-gap)]">
            <div className="inline-flex items-center gap-[var(--space-1-5)] rounded-full border border-[var(--status-optimal)]/30 bg-[var(--status-optimal)]/10 px-[var(--dash-badge-padding-x)] py-[var(--dash-badge-padding-y)] text-[var(--dash-badge-text-size)] font-bold tracking-wider text-[var(--status-optimal)] shadow-sm">
              <span className="inline-flex h-[var(--dash-status-dot-size)] w-[var(--dash-status-dot-size)] rounded-full bg-[var(--status-optimal)]" />
              <span>{isArmed ? "INCIDENT DETECTION ARMED" : "STANDBY"}</span>
            </div>

            {isArmed && effectiveLastSeen && (
              <span className="hidden sm:inline-flex items-center gap-[var(--space-1)] text-[var(--font-size-xs)] font-mono text-[var(--color-text-muted)]">
                <span className="h-[var(--dash-status-dot-size)] w-[var(--dash-status-dot-size)] rounded-full bg-[var(--status-optimal)]" />
                Last sync: {lastSeenText || "Just now"}
              </span>
            )}
          </div>
        </div>

        <p className="mt-[var(--space-0-5)] text-sm text-[var(--color-text-secondary)] font-medium">
          {selectedDevice
            ? `${selectedDevice.deviceName || selectedDevice.name || "TrailGuard Wearable"} · Live trail telemetry and incident monitoring.`
            : "No device selected · Pair your wearable in Settings."}
        </p>
      </div>

      <div
        data-tour="command-search"
        className="flex shrink-0 items-center gap-[var(--space-2)]"
      >
        {/* Top Header Command Search Trigger (routed to single global SearchModal in Sidebar) */}
        <button
          type="button"
          onClick={openGlobalSearch}
          title="Search incidents, actions, navigation (⌘K)"
          className="hidden md:flex items-center gap-2.5 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-medium text-[var(--color-text-secondary)] transition-colors duration-120 hover:border-[var(--color-text)] hover:bg-[var(--color-text)] hover:text-[var(--color-bg)] cursor-pointer group"
        >
          <TbSearch className="h-4 w-4 text-teal-500 group-hover:text-current shrink-0" strokeWidth={1.85} />
          <span>Quick search or command…</span>
          <kbd className="ml-2 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold border border-current/25 opacity-80">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={() => triggerOnboardingTour("manual")}
          title="Interactive Dashboard Control Guide"
          aria-label="Start Guided Control Tour"
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--color-surface)] px-3 text-xs font-semibold text-[var(--color-text)] transition-colors duration-120 hover:border-[var(--color-text)] hover:bg-[var(--color-text)] hover:text-[var(--color-bg)] cursor-pointer group"
        >
          <TbCompass className="h-4 w-4 text-teal-500 group-hover:text-current shrink-0" strokeWidth={1.85} />
          <span className="hidden sm:inline">Guide</span>
        </button>

        <NotificationBell notifications={notifications} />
      </div>
    </header>
  );
}
