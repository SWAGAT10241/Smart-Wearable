import { useState, useEffect, useCallback } from "react";
import { historyRequestsApi } from "../../lib/apiClient";
import {
  TbCalendar,
  TbChevronDown,
  TbChevronUp,
  TbCircleCheck,
  TbCircleX,
  TbClock,
  TbCloudDownload,
} from "react-icons/tb";

function toDateInputValue(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function HistorySharePanel({
  deviceId,
  customWindow,
  onApplyCustomRange,
  onLoadSnapshot,
}) {
  const [expanded, setExpanded] = useState(false);
  const [fromInput, setFromInput] = useState(() =>
    toDateInputValue(new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)),
  );
  const [toInput, setToInput] = useState(() => toDateInputValue(new Date()));
  const [reason, setReason] = useState("");
  const [outgoing, setOutgoing] = useState([]);
  const [pending, setPending] = useState([]);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadRequests = useCallback(async () => {
    if (!deviceId) return;
    try {
      const [outList, pendList] = await Promise.allSettled([
        historyRequestsApi.outgoing(deviceId),
        historyRequestsApi.pending(),
      ]);

      if (outList.status === "fulfilled" && Array.isArray(outList.value)) {
        setOutgoing(outList.value);
      }
      if (pendList.status === "fulfilled" && Array.isArray(pendList.value)) {
        setPending(pendList.value);
      }
    } catch {
      // Optional panel refresh errors are surfaced when user acts
    }
  }, [deviceId]);

  useEffect(() => {
    if (expanded && deviceId) {
      loadRequests();
    }
  }, [expanded, deviceId, loadRequests]);

  const validateDates = () => {
    const fromDate = new Date(fromInput);
    const toDate = new Date(toInput);
    if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
      setFeedback({ type: "error", text: "Please select valid start and end timestamps." });
      return null;
    }
    const diffMs = toDate.getTime() - fromDate.getTime();
    if (diffMs <= 0) {
      setFeedback({ type: "error", text: "Start time must be earlier than end time." });
      return null;
    }
    if (diffMs > 7 * 24 * 60 * 60 * 1000) {
      setFeedback({ type: "error", text: "Custom range is bounded to 7 days maximum." });
      return null;
    }
    return { fromIso: fromDate.toISOString(), toIso: toDate.toISOString() };
  };

  const handleApplyWindow = (e) => {
    e.preventDefault();
    const parsed = validateDates();
    if (!parsed) return;
    setFeedback(null);
    onApplyCustomRange?.(parsed.fromIso, parsed.toIso);
  };

  const handleRequestFromUser = async () => {
    if (!deviceId || busy) return;
    const parsed = validateDates();
    if (!parsed) return;

    setBusy(true);
    setFeedback(null);
    try {
      await historyRequestsApi.create({
        deviceId,
        from: parsed.fromIso,
        to: parsed.toIso,
        reason: reason.trim() || undefined,
      });
      setReason("");
      setFeedback({
        type: "success",
        text: "Consent request sent. Waiting for wearable owner approval.",
      });
      await loadRequests();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Could not create history request.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleViewSnapshot = async (requestId) => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const snapshot = await historyRequestsApi.snapshot(requestId);
      onLoadSnapshot?.(snapshot);
      setFeedback({
        type: "success",
        text: `Loaded shared snapshot (${snapshot.counts?.vitals || 0} vitals, ${snapshot.counts?.locations || 0} GPS points).`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to load shared telemetry snapshot.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRespondPending = async (requestId, decision) => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      await historyRequestsApi.respond(requestId, decision, {
        vitals: [],
        environment: [],
        locations: [],
      });
      setFeedback({
        type: "success",
        text:
          decision === "approve"
            ? "Request approved."
            : "Request declined.",
      });
      await loadRequests();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to respond to request.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] px-4 py-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
          <TbCalendar className="h-4 w-4 text-teal-600 dark:text-teal-400" strokeWidth={1.85} />
          <span>Custom Date Range & Consent Pull (7-Day Max)</span>
          {customWindow?.from && (
            <span className="rounded-[var(--radius-sm)] border border-teal-500/30 bg-teal-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">
              Custom Window Active
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="inline-flex min-h-10 sm:min-h-8 items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] cursor-pointer"
        >
          <span>{expanded ? "Hide Range & Requests" : "Custom Range / Request User"}</span>
          {expanded ? (
            <TbChevronUp className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
          ) : (
            <TbChevronDown className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
          )}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 space-y-3 border-t border-[var(--border-default)] pt-3">
          {feedback && (
            <div
              role="status"
              className={`rounded-[var(--radius-md)] border px-3 py-2 text-xs font-medium ${
                feedback.type === "error"
                  ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <form onSubmit={handleApplyWindow} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 items-end">
            <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--text-secondary)]">
              <span>From</span>
              <input
                type="datetime-local"
                value={fromInput}
                onChange={(e) => setFromInput(e.target.value)}
                className="rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-teal-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]/50"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--text-secondary)]">
              <span>To</span>
              <input
                type="datetime-local"
                value={toInput}
                onChange={(e) => setToInput(e.target.value)}
                className="rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-teal-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]/50"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-[var(--text-secondary)]">
              <span>Request Note (Optional)</span>
              <input
                type="text"
                maxLength={240}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Pre-incident trail review"
                className="rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-teal-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]/50"
              />
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="whitespace-nowrap rounded-[var(--btn-radius)] border-[1.5px] border-[var(--border-strong)] bg-transparent px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] cursor-pointer"
              >
                Apply Range
              </button>
              <button
                type="button"
                disabled={busy || !deviceId}
                onClick={handleRequestFromUser}
                className="inline-flex whitespace-nowrap items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--action-primary)] bg-[var(--action-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-on-action)] transition-colors hover:bg-[var(--action-primary-hover)] disabled:opacity-50 cursor-pointer"
              >
                <TbCloudDownload className="h-3.5 w-3.5" strokeWidth={1.85} />
                <span>Request From User</span>
              </button>
            </div>
          </form>

          {/* Pending Requests for Device Owner */}
          {pending.length > 0 && (
            <div className="space-y-1.5 rounded-[var(--radius-md)] border border-amber-500/30 bg-amber-500/10 p-3">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                Pending Consent Requests ({pending.length})
              </div>
              {pending.map((reqItem) => (
                <div
                  key={reqItem.requestId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[var(--text-primary)]">
                      {reqItem.reason}
                    </div>
                    <div className="font-mono text-xs text-[var(--text-muted)]">
                      {new Date(reqItem.windowStart).toLocaleString()} –{" "}
                      {new Date(reqItem.windowEnd).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRespondPending(reqItem.requestId, "approve")}
                      className="inline-flex items-center gap-1 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--action-primary)] bg-[var(--action-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--text-on-action)] hover:bg-[var(--action-primary-hover)] transition-colors cursor-pointer"
                    >
                      <TbCircleCheck className="h-3.5 w-3.5" strokeWidth={1.85} />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRespondPending(reqItem.requestId, "reject")}
                      className="inline-flex items-center gap-1 rounded-[var(--btn-radius)] border border-transparent bg-transparent px-2.5 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
                    >
                      <TbCircleX className="h-3.5 w-3.5" strokeWidth={1.85} />
                      <span>Decline</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Outgoing Requests */}
          {outgoing.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Recent History Requests
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {outgoing.slice(0, 4).map((item) => (
                  <div
                    key={item.requestId}
                    className="flex items-center justify-between gap-2 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-elevated)] p-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--text-primary)]">
                        <TbClock className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" strokeWidth={1.85} />
                        <span className="truncate">
                          {new Date(item.windowStart).toLocaleDateString()} –{" "}
                          {new Date(item.windowEnd).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs capitalize text-[var(--text-muted)]">
                        Status: {item.status}
                      </div>
                    </div>

                    {item.status === "fulfilled" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleViewSnapshot(item.requestId)}
                        className="shrink-0 rounded-[var(--btn-radius)] border border-teal-500/35 bg-teal-500/15 px-2.5 py-1 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:bg-teal-500/25 cursor-pointer"
                      >
                        Load Snapshot
                      </button>
                    ) : (
                      <span className="shrink-0 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-0.5 font-mono text-xs uppercase text-[var(--text-muted)]">
                        {item.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
