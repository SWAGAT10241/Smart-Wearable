import { Link } from "react-router-dom";
import { FiArrowRight, FiAlertTriangle, FiCheckCircle } from "react-icons/fi";

const STATUS_META = {
  resolved: {
    label: "Resolved",
    className:
      "border-[var(--border-accent)] bg-[var(--surface-accent)] text-[var(--text-success)]",
  },
  confirmed_false_alarm: {
    label: "False alarm",
    className:
      "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]",
  },
  sos_triggered: {
    label: "SOS triggered",
    className:
      "border-[var(--border-error)] bg-[var(--surface-error)] text-[var(--text-error)]",
  },
  detected: {
    label: "Detected",
    className:
      "border-amber-400/30 bg-[var(--surface-warning)] text-[var(--text-warning)]",
  },
};

function formatEventTime(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "Unknown time";

  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function RecentEventsCard({ recentFalls = [] }) {
  return (
    <section className="flex h-full min-h-[380px] flex-col rounded-[22px] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 shadow-[var(--shadow-card)]">
      <div className="flex shrink-0 items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            Recent Events
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Latest fall detections
          </p>
        </div>

        <span className="shrink-0 rounded-full border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--text-secondary)]">
          {recentFalls.length} total
        </span>
      </div>

      <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-0.5">
        {recentFalls.length === 0 ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[var(--border-accent)] bg-[var(--surface-accent)] p-6 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface-card)] text-[var(--text-success)] shadow-sm">
              <FiCheckCircle aria-hidden="true" className="text-[22px]" />
            </div>

            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                No fall events detected
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                All clear — your wearable is monitoring normally.
              </p>
            </div>
          </div>
        ) : (
          <ul className="flex list-none flex-col gap-2 p-0">
            {recentFalls.map((fall) => {
              const meta = STATUS_META[fall.status] || STATUS_META.detected;
              const isSevere = fall.severity === "severe";

              return (
                <li
                  key={fall._id}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-elevated)] p-3 transition-colors hover:border-[var(--border-strong)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          isSevere
                            ? "bg-[var(--surface-error)] text-[var(--text-error)]"
                            : "bg-[var(--surface-warning)] text-[var(--text-warning)]"
                        }`}
                      >
                        <FiAlertTriangle
                          aria-hidden="true"
                          className="text-[15px]"
                        />
                      </span>

                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          {formatEventTime(fall.timestamp)}
                        </p>
                        <p className="mt-0.5 text-xs capitalize text-[var(--text-secondary)]">
                          {fall.severity || "Moderate"} fall
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${meta.className}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Link
        to="/history"
        className="mt-3 inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
      >
        View fall history
        <FiArrowRight aria-hidden="true" className="text-[14px]" />
      </Link>
    </section>
  );
}
