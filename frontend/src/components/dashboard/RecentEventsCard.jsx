import { useState } from "react";
import { IoShieldCheckmarkOutline, IoAlertOutline, IoSpeedometerOutline } from "react-icons/io5";
import ActiveRescueQueueModal from "../rescue/ActiveRescueQueueModal";

export default function RecentEventsCard({ recentFalls = [] }) {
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
        className="flex h-full min-h-[var(--dash-card-min-height)] flex-col rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[var(--card-padding)] shadow-[var(--shadow-card)] transition-all"
      >
        <div className="mb-[var(--space-3)] flex shrink-0 items-center justify-between">
          <div className="flex items-center gap-2">
            <IoShieldCheckmarkOutline className="h-5 w-5 text-teal-400 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-[var(--color-text)]">
              Incident Monitor
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openTriage(recentFalls[0] || null)}
              className="flex items-center gap-1 rounded-full border border-teal-500/30 bg-teal-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-teal-300 hover:bg-teal-500/20 transition cursor-pointer"
            >
              <IoSpeedometerOutline className="h-3 w-3" />
              <span>Triage & Risk</span>
            </button>

            <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface-alt)] px-[var(--dash-badge-padding-x)] py-[var(--dash-badge-padding-y)] font-mono text-[var(--dash-badge-text-size)] font-semibold text-[var(--color-text-secondary)]">
              {recentFalls.length} today
            </span>
          </div>
        </div>

      <div
        data-lenis-prevent="true"
        className="min-h-0 flex-1 overflow-y-auto pr-[var(--space-1)] scrollbar-thin"
      >
        {recentFalls.length === 0 ? (
          <div
            className="flex h-full flex-col items-center justify-center gap-2.5 rounded-[var(--radius-card-inner)] border p-[var(--space-6)] text-center transition-all"
            style={{
              borderColor: "oklch(0.60 0.18 155 / 0.25)",
              background: "oklch(0.24 0.10 155 / 0.08)",
            }}
          >
            {/* Live Monitoring Heartbeat Radar Ring */}
            <div className="relative flex h-12 w-12 items-center justify-center">
              <span
                className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60"
                style={{ background: "oklch(0.60 0.18 155 / 0.35)" }}
              />
              <div
                className="relative flex h-10 w-10 items-center justify-center rounded-full border"
                style={{
                  background: "oklch(0.24 0.10 155 / 0.35)",
                  borderColor: "oklch(0.60 0.18 155)",
                  color: "oklch(0.96 0.16 155)",
                }}
              >
                <IoShieldCheckmarkOutline className="h-5 w-5" />
              </div>
            </div>

            <div>
              <div className="text-sm font-bold tracking-tight text-[var(--color-text)]">
                Incident Detection Armed
              </div>

              <div
                className="mt-1 text-xs font-semibold tracking-wide font-mono"
                style={{ color: "oklch(0.85 0.18 155)" }}
              >
                NOMINAL · 50Hz IMU SAMPLING ACTIVE
              </div>

              <p className="mt-1.5 text-[11px] text-[var(--color-text-muted)] max-w-[240px] mx-auto">
                No impact shocks or fall vectors registered during the current monitoring session.
              </p>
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
                        {fall.severity} impact event · Click for Risk Engine
                      </div>
                    </div>

                    <span
                      className="shrink-0 rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider font-mono border"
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
                      {fall.status?.replace(/_/g, " ") || "DETECTED"}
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
    />
  </>
  );
}
