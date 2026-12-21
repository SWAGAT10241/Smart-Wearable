import { TbCompass, TbSearch } from "react-icons/tb";
import NotificationBell from "../app/NotificationBell";
import ReadinessMenu from "./ReadinessMenu";
import useUpdatedTime from "../../hooks/useUpdatedTime";
import { triggerOnboardingTour } from "../../lib/onboardingTour";

export default function DashboardHeader({
  user,
  devices = [],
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
            Safety Overview
          </h1>

          <div className="flex items-center gap-[var(--dash-status-group-gap)]">
            <div
              className={`inline-flex items-center gap-[var(--space-1-5)] rounded-full border px-[var(--dash-badge-padding-x)] py-[var(--dash-badge-padding-y)] text-[var(--dash-badge-text-size)] font-bold tracking-wider ${
                isArmed
                  ? "border-[var(--status-optimal)]/30 bg-[var(--status-optimal)]/10 text-[var(--status-optimal)]"
                  : "border-[var(--status-warning)]/35 bg-[var(--status-warning)]/10 text-[var(--status-warning)]"
              }`}
            >
              <span
                className={`inline-flex h-[var(--dash-status-dot-size)] w-[var(--dash-status-dot-size)] rounded-full ${
                  isArmed ? "bg-[var(--status-optimal)]" : "bg-[var(--status-warning)]"
                }`}
              />
              <span>{isArmed ? "INCIDENT DETECTION ARMED" : "STANDBY"}</span>
            </div>

            {isArmed && effectiveLastSeen && (
              <span className="hidden sm:inline-flex items-center text-[var(--font-size-xs)] font-mono text-[var(--color-text-muted)]">
                Last sync: {lastSeenText || "Just now"}
              </span>
            )}
          </div>
        </div>

        <p className="mt-[var(--space-0-5)] text-sm text-[var(--color-text-secondary)] font-medium">
          {selectedDevice
            ? `${selectedDevice.deviceName || selectedDevice.name || "TrailGuard Wearable"} · Live vitals & trail status.`
            : "No device selected · Pair your wearable in Settings."}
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
          className="inline-flex h-10 w-10 items-center justify-center gap-2 rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] text-xs font-medium text-[var(--color-text-secondary)] transition-colors duration-120 hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 cursor-pointer md:h-auto md:w-auto md:px-3 md:py-2"
        >
          <TbSearch className="h-4 w-4 md:h-3.5 md:w-3.5 text-teal-600 dark:text-teal-400 shrink-0" strokeWidth={1.85} />
          <span className="hidden md:inline">Search…</span>
          <kbd className="hidden md:inline ml-1 rounded-[var(--radius-xs)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-text-muted)]">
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
          lastSeen={lastSeen}
        />

        <NotificationBell notifications={notifications} />
      </div>
    </header>
  );
}
