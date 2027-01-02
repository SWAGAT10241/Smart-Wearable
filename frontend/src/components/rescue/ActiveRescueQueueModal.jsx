import { useState, useEffect, useCallback } from "react";
import {
  TbAlertTriangle,
  TbCheck,
  TbMapPin,
  TbPhone,
  TbRefresh,
  TbShieldCheck,
  TbUrgent,
  TbUserPlus,
  TbX,
} from "react-icons/tb";
import { emergencyApi, fallsApi } from "../../lib/apiClient";
import { useAuth } from "../../context/AuthContext";
import { RescueQueueSkeleton } from "../common/Skeleton";
import KinematicRiskBreakdown from "./KinematicRiskBreakdown";
import { useDialogFocusRestore } from "../../hooks/useDialogFocusRestore";

const SESSION_BADGE_STYLES = {
  escalated: {
    color: "oklch(0.62 0.22 25)",
    bg: "oklch(0.62 0.22 25 / 0.14)",
    border: "oklch(0.62 0.22 25 / 0.35)",
  },
  resolved: {
    color: "oklch(0.58 0.17 155)",
    bg: "oklch(0.58 0.17 155 / 0.14)",
    border: "oklch(0.58 0.17 155 / 0.35)",
  },
  default: {
    color: "oklch(0.68 0.18 65)",
    bg: "oklch(0.68 0.18 65 / 0.14)",
    border: "oklch(0.68 0.18 65 / 0.35)",
  },
};

export default function ActiveRescueQueueModal({
  isOpen,
  onClose,
  initialIncident = null,
  onIncidentUpdated = null,
}) {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [localFallStatus, setLocalFallStatus] = useState(null);
  useDialogFocusRestore(isOpen);

  useEffect(() => {
    setLocalFallStatus(initialIncident?.status || null);
    setSuccessMsg(null);
    setErrorMsg(null);
  }, [initialIncident]);

  const fetchActiveSessions = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await emergencyApi.activeSessions();
      const list = Array.isArray(res) ? res : res?.sessions || [];
      setSessions(list);
      if (list.length > 0 && !selectedSessionId) {
        setSelectedSessionId(list[0].sessionId);
      }
    } catch (err) {
      console.warn("Could not load active emergency sessions:", err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedSessionId]);

  useEffect(() => {
    if (isOpen) {
      fetchActiveSessions();
    }
  }, [isOpen, fetchActiveSessions]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const fallbackOperator = {
    username: user?.username || "Operator",
    phoneNumber: user?.phoneNumber || "--",
  };

  const isLiveSession = sessions.length > 0;
  const currentSession =
    sessions.find((s) => s.sessionId === selectedSessionId) ||
    sessions[0] ||
    (initialIncident
      ? {
          sessionId: initialIncident._id || "INCIDENT-REVIEW",
          fallId: initialIncident._id || null,
          isFallReview: true,
          triggerType:
            initialIncident.severity === "severe"
              ? "fall_confirmed"
              : "impact_detected",
          status: localFallStatus || initialIncident.status || "detected",
          location: initialIncident.location || null,
          deviceId: initialIncident.deviceId || "--",
          userId: fallbackOperator,
        }
      : null);

  const canRespondRole = ["responder", "coordinator", "admin"].includes(
    user?.role,
  );
  const canJoinSession =
    isLiveSession && !currentSession?.isFallReview && canRespondRole;
  const canEscalateLive =
    isLiveSession && !currentSession?.isFallReview && canRespondRole;
  const canTriggerFallSos =
    Boolean(currentSession?.isFallReview && currentSession?.fallId);

  const handleJoin = async () => {
    if (!canJoinSession || !currentSession?.sessionId) {
      setErrorMsg(
        !isLiveSession
          ? "Joining requires an active emergency session."
          : "Responder role is required to join a rescue mission.",
      );
      return;
    }
    setActionBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await emergencyApi.joinSession(currentSession.sessionId);
      setSuccessMsg("Joined rescue response mission.");
      await fetchActiveSessions();
    } catch (err) {
      setErrorMsg(err.message || "Failed to join mission");
    } finally {
      setActionBusy(false);
    }
  };

  const handleEscalate = async () => {
    if (!currentSession?.sessionId) return;
    setActionBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      if (canTriggerFallSos) {
        await fallsApi.updateStatus(currentSession.fallId, "sos_triggered");
        setLocalFallStatus("sos_triggered");
        setSuccessMsg("Incident escalated to SOS triggered.");
        if (typeof onIncidentUpdated === "function") onIncidentUpdated();
      } else if (canEscalateLive) {
        await emergencyApi.updateStatus(
          currentSession.sessionId,
          "escalated",
          "SAR helicopter unit dispatched to GPS coordinates",
        );
        setSuccessMsg("SAR dispatch requested.");
        await fetchActiveSessions();
      } else {
        setErrorMsg("Responder role is required to dispatch SAR.");
      }
    } catch (err) {
      setErrorMsg(err.message || "Failed to escalate incident");
    } finally {
      setActionBusy(false);
    }
  };

  const handleResolve = async () => {
    if (!currentSession?.sessionId) return;
    setActionBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      if (currentSession.isFallReview && currentSession.fallId) {
        await fallsApi.updateStatus(currentSession.fallId, "resolved");
        setLocalFallStatus("resolved");
        setSuccessMsg("Incident marked as resolved.");
        if (typeof onIncidentUpdated === "function") onIncidentUpdated();
      } else {
        await emergencyApi.updateStatus(
          currentSession.sessionId,
          "resolved",
          "Hiker assisted and cleared by rescue responder",
        );
        setSuccessMsg("Emergency session marked as resolved.");
        await fetchActiveSessions();
      }
    } catch (err) {
      setErrorMsg(err.message || "Failed to resolve incident");
    } finally {
      setActionBusy(false);
    }
  };

  const sessionList =
    sessions.length > 0 ? sessions : currentSession ? [currentSession] : [];
  const activeCount = sessions.length || (initialIncident ? 1 : 0);
  const isSevere = currentSession?.triggerType === "fall_confirmed";
  const hasCoords =
    Number.isFinite(Number(currentSession?.location?.latitude)) &&
    Number.isFinite(Number(currentSession?.location?.longitude));
  const coordsLabel = hasCoords
    ? `${Number(currentSession.location.latitude).toFixed(5)}, ${Number(
        currentSession.location.longitude,
      ).toFixed(5)}`
    : "--";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rescue Dispatch and Triage"
      data-lenis-prevent="true"
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 animate-fade-in"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close rescue dispatch modal"
        data-lenis-prevent="true"
        onClick={onClose}
        className="fixed inset-0 bg-[oklch(0_0_0/0.60)] backdrop-blur-sm cursor-default"
      />
      <div
        data-lenis-prevent="true"
        className="relative z-10 flex w-[880px] max-w-[96vw] max-h-[90vh] flex-col overflow-hidden rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--color-text)] shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-default)] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)] text-teal-600 dark:text-teal-400">
              <TbAlertTriangle className="h-5 w-5" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-sans text-base font-bold tracking-tight text-[var(--color-text)]">
                  Rescue Dispatch & Triage
                </h2>
                <span className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
                  {activeCount} ACTIVE
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--color-text-muted)] font-mono truncate">
                Incident assessment and responder coordination
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={fetchActiveSessions}
              disabled={loading}
              aria-label="Refresh active incidents"
              title="Refresh queue"
              className="flex h-10 w-10 items-center justify-center rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 transition-[color,background-color,transform] active:scale-[0.98] cursor-pointer"
            >
              <TbRefresh
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                strokeWidth={1.85}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close rescue modal"
              title="Close modal"
              className="flex h-10 w-10 items-center justify-center rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 transition-[color,background-color,transform] active:scale-[0.98] cursor-pointer"
            >
              <TbX className="h-4 w-4" strokeWidth={1.85} />
            </button>
          </div>
        </div>

        {/* Loading or Empty State (no active emergency session or incident selected) */}
        {loading && !currentSession ? (
          <RescueQueueSkeleton />
        ) : !currentSession ? (
          <div className="flex flex-col items-center justify-center gap-2.5 p-10 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--status-optimal)]">
              <TbShieldCheck className="h-6 w-6" strokeWidth={1.85} />
            </div>
            <h3 className="text-sm font-bold text-[var(--color-text)]">
              No Active Incidents
            </h3>
            <p className="max-w-sm text-xs text-[var(--color-text-muted)]">
              All monitored sensors are nominal. Detected falls or SOS alerts appear here with risk scoring and dispatch controls.
            </p>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col md:flex-row overflow-hidden">
            {/* Left Queue Column (only shown when inspecting a queue or multi-session list) */}
            <div className="w-full md:w-[270px] shrink-0 border-b md:border-b-0 md:border-r border-[var(--border-default)] bg-[var(--surface-elevated)]/30 p-3.5 overflow-y-auto space-y-2">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                Incident Queue ({sessionList.length})
              </div>

              {sessionList.map((s) => {
                const isSelected =
                  s?.sessionId === (currentSession?.sessionId || selectedSessionId);
                const badgeStyle =
                  SESSION_BADGE_STYLES[s?.status] || SESSION_BADGE_STYLES.default;
                const itemCoords =
                  Number.isFinite(Number(s?.location?.latitude)) &&
                  Number.isFinite(Number(s?.location?.longitude))
                    ? `${Number(s.location.latitude).toFixed(4)}, ${Number(
                        s.location.longitude,
                      ).toFixed(4)}`
                    : "Coordinates unavailable";

                return (
                  <button
                    key={s?.sessionId}
                    type="button"
                    onClick={() => setSelectedSessionId(s?.sessionId)}
                    className={`w-full text-left rounded-[var(--radius-lg)] p-3 border transition-colors cursor-pointer ${
                      isSelected
                        ? "border-teal-500/60 bg-[var(--surface-card)] shadow-xs"
                        : "border-[var(--border-default)] bg-transparent hover:bg-[var(--surface-hover)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[var(--color-text)] truncate">
                        {s?.userId?.username || fallbackOperator.username}
                      </span>
                      <span
                        className="shrink-0 rounded-[var(--radius-sm)] px-1.5 py-0.5 font-mono text-xs font-bold uppercase border"
                        style={{
                          color: badgeStyle.color,
                          borderColor: badgeStyle.border,
                          background: badgeStyle.bg,
                        }}
                      >
                        {String(s?.status || "detected").replace(/_/g, " ")}
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center gap-1.5 text-xs font-mono text-[var(--color-text-secondary)]">
                      <TbMapPin
                        className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0"
                        strokeWidth={1.85}
                      />
                      <span className="truncate">{itemCoords}</span>
                    </div>

                    <div className="mt-1 text-xs font-mono text-[var(--color-text-muted)] uppercase">
                      {s?.triggerType?.replace(/_/g, " ") || "Fall Detected"}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Detail & Risk Breakdown */}
            <div className="flex-1 p-5 overflow-y-auto space-y-4">
              {errorMsg && (
                <div className="rounded-[var(--radius-md)] border border-[var(--border-error)] bg-[var(--surface-error)] p-3 text-xs text-[var(--text-error)] font-mono">
                  {errorMsg}
                </div>
              )}

              {/* Subject Summary & Dispatch Controls */}
              <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-elevated)]/30 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-3">
                  <div>
                    <div className="text-sm font-bold text-[var(--color-text)]">
                      {currentSession.userId?.username || fallbackOperator.username}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-mono text-[var(--color-text-secondary)]">
                      <span>Device: {currentSession.deviceId || "--"}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <TbPhone className="h-3.5 w-3.5" strokeWidth={1.85} />
                        {currentSession.userId?.phoneNumber || "--"}
                      </span>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 py-1 font-mono text-xs text-[var(--color-text)]">
                    <TbMapPin
                      className="h-4 w-4 text-teal-600 dark:text-teal-400 shrink-0"
                      strokeWidth={1.85}
                    />
                    <span className="tabular-nums">WGS84: {coordsLabel}</span>
                  </div>
                </div>

                {/* Action Buttons (Unified --btn-radius geometry) */}
                {successMsg && (
                  <p
                    role="status"
                    className="rounded-[var(--radius-md)] border border-[var(--status-optimal)]/35 bg-[var(--status-optimal)]/10 px-3 py-1.5 text-xs font-medium text-[var(--status-optimal)]"
                  >
                    {successMsg}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={actionBusy || !canJoinSession}
                    title={
                      canJoinSession
                        ? "Join this active emergency response"
                        : !isLiveSession
                          ? "Only available during an active emergency session"
                          : "Responder role required to join"
                    }
                    onClick={handleJoin}
                    className="inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--border-strong)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] hover:border-[var(--color-text)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <TbUserPlus className="h-3.5 w-3.5" strokeWidth={1.85} />
                    <span>Join as Responder</span>
                  </button>

                  <button
                    type="button"
                    disabled={
                      actionBusy || (!canEscalateLive && !canTriggerFallSos)
                    }
                    title={
                      canTriggerFallSos
                        ? "Escalate this fall event to SOS triggered"
                        : canEscalateLive
                          ? "Dispatch SAR unit for this active session"
                          : "Responder role required to dispatch SAR"
                    }
                    onClick={handleEscalate}
                    className="inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--action-destructive)] bg-[var(--action-destructive)] px-3 py-1.5 text-xs font-semibold text-[var(--text-on-action)] hover:bg-[var(--action-destructive-hover)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <TbUrgent className="h-3.5 w-3.5" strokeWidth={1.85} />
                    <span>
                      {canTriggerFallSos ? "Escalate SOS" : "Dispatch SAR"}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={
                      actionBusy || currentSession?.status === "resolved"
                    }
                    onClick={handleResolve}
                    className="inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--action-primary)] bg-[var(--action-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-on-action)] hover:bg-[var(--action-primary-hover)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <TbCheck className="h-3.5 w-3.5" strokeWidth={1.85} />
                    <span>
                      {currentSession?.status === "resolved"
                        ? "Resolved"
                        : "Mark Resolved"}
                    </span>
                  </button>
                </div>
              </div>

              <KinematicRiskBreakdown
                riskData={currentSession.initialRisk || null}
                isSevere={isSevere}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
