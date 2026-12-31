import { useState } from "react";
import { Link } from "react-router-dom";
import { TbArrowRight, TbGauge, TbShieldCheck } from "react-icons/tb";
import ActiveRescueQueueModal from "../rescue/ActiveRescueQueueModal";
import { prefetchRoute } from "../../utils/prefetch";

export default function RecentEventsCard({
  recentFalls = [],
  onIncidentUpdated = null,
  hasDevice = true,
}) {
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openTriage = (incident = null) => {
    setSelectedIncident(incident);
    setIsModalOpen(true);
  };

  return (
    <>
      <section
        data-tour="recent-events"
        className="flex h-full min-h-[var(--dash-card-min-height)] flex-col rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[var(--card-padding)] shadow-[var(--shadow-card)] transition-colors"
      >
        <div className="mb-[var(--space-3)] flex shrink-0 flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TbShieldCheck className="h-5 w-5 text-teal-600 dark:text-teal-400 shrink-0" strokeWidth={1.85} />
            <h2 className="whitespace-nowrap text-base sm:text-lg font-bold tracking-tight text-[var(--color-text)]">
              Incident Monitor
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openTriage(recentFalls[0] || null)}
              className="flex min-h-9 items-center gap-1 whitespace-nowrap rounded-[var(--btn-radius)] border-[1.5px] border-teal-600 dark:border-teal-400 bg-transparent px-2.5 py-1 font-mono text-xs font-bold text-teal-700 dark:text-teal-400 hover:bg-teal-600 dark:hover:bg-teal-400 hover:text-white dark:hover:text-slate-950 transition-colors cursor-pointer"
            >
              <TbGauge className="h-3 w-3 shrink-0" strokeWidth={1.85} />
              <span>Triage & Risk</span>
            </button>

            <Link
              to="/history"
              onMouseEnter={() => prefetchRoute("/history")}
              onFocus={() => prefetchRoute("/history")}
              onTouchStart={() => prefetchRoute("/history")}
              className="flex min-h-9 items-center gap-1 whitespace-nowrap rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--color-text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--color-text)] transition-colors"
            >
              <span>History</span>
              <TbArrowRight className="h-3 w-3 shrink-0" strokeWidth={1.85} />
            </Link>

            <span className="whitespace-nowrap rounded-full border border-[var(--color-border)] bg-[var(--color-surface-alt)] px-[var(--dash-badge-padding-x)] py-[var(--dash-badge-padding-y)] font-mono text-[var(--dash-badge-text-size)] font-semibold text-[var(--color-text-secondary)]">
              {recentFalls.length} recent
            </span>
          </div>
        </div>

      <div
        data-lenis-prevent="true"
        className="min-h-0 flex-1 overflow-y-auto pr-[var(--space-1)] scrollbar-thin"
      >
        {recentFalls.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 rounded-[var(--radius-card-inner)] border border-[var(--border-default)] bg-[var(--surface-elevated)]/40 p-[var(--space-6)] text-center">
            <TbShieldCheck
              className="h-6 w-6 text-[var(--status-optimal)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />

            <div>
              <div className="text-sm font-semibold tracking-tight text-[var(--color-text)]">
                No Incidents Recorded
              </div>

              <p className="mt-1 text-xs text-[var(--color-text-muted)] max-w-[230px] mx-auto">
                {hasDevice
                  ? "Fall alerts will appear here when triggered."
                  : "Pair a TrailGuard wearable to monitor fall impact events."}
              </p>

              {!hasDevice && (
                <Link
                  to="/settings?tab=wearables"
                  className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-[var(--btn-radius)] border border-teal-600/40 dark:border-teal-400/40 bg-teal-500/10 px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 transition-colors hover:bg-teal-500/20"
                >
                  <span>Pair Wearable</span>
                  <TbArrowRight className="h-3.5 w-3.5" strokeWidth={1.85} />
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-[var(--space-2)]">
            {recentFalls.map((fall) => {
              const isSevere = fall.severity === "severe";
              return (
                <div
                  key={fall._id}
                  onClick={() => openTriage(fall)}
                  role="button"
                  tabIndex={0}
                  title="Click to view Kinematic Risk Breakdown and Dispatch Triage"
                  onKeyDown={(e) => e.key === "Enter" && openTriage(fall)}
                  className="rounded-[var(--radius-card-inner)] border border-[var(--color-border)] bg-[var(--color-surface-alt)] p-[var(--space-3)] transition hover:border-teal-400/40 hover:bg-white/[0.04] cursor-pointer relative overflow-hidden"
                  style={{
                    borderLeftWidth: "3px",
                    borderLeftColor: isSevere ? "oklch(0.65 0.22 25)" : "oklch(0.75 0.18 70)",
                  }}
                >
                  <div className="flex items-start justify-between gap-[var(--space-3)]">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--color-text)]">
                        {new Date(fall.timestamp).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </div>

                      <div className="mt-[var(--space-0-5)] text-xs capitalize text-[var(--color-text-secondary)] font-medium">
                        {fall.severity ? `${fall.severity} impact` : "Impact event"}
                      </div>
                    </div>

                    <span
                      className="shrink-0 rounded px-2 py-0.5 text-xs font-bold uppercase tracking-wider font-mono border"
                      style={
                        isSevere
                          ? {
                              background: "oklch(0.26 0.12 25)",
                              borderColor: "oklch(0.65 0.22 25)",
                              color: "oklch(0.96 0.20 25)",
                            }
                          : {
                              background: "oklch(0.26 0.10 70)",
                              borderColor: "oklch(0.65 0.18 70)",
                              color: "oklch(0.96 0.16 70)",
                            }
                      }
                    >
                      {fall.status ? fall.status.replace(/_/g, " ") : "--"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>

    {/* Live Rescue Missions & Kinematic Risk Breakdown Modal */}
    <ActiveRescueQueueModal
      isOpen={isModalOpen}
      onClose={() => setIsModalOpen(false)}
      initialIncident={selectedIncident}
      onIncidentUpdated={onIncidentUpdated}
    />
  </>
  );
}
