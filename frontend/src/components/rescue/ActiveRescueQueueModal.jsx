import { useState, useEffect, useCallback } from "react";
import {
  PiAirplaneTilt,
  PiArrowsClockwise,
  PiChecks,
  PiMapPin,
  PiPhone,
  PiShieldCheck,
  PiUserPlus,
  PiWarningCircle,
  PiX,
} from "react-icons/pi";
import { emergencyApi } from "../../lib/apiClient";
import { useAuth } from "../../context/AuthContext";
import KinematicRiskBreakdown from "./KinematicRiskBreakdown";

export default function ActiveRescueQueueModal({ isOpen, onClose, initialIncident = null }) {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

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

  const currentSession =
    sessions.find((s) => s.sessionId === selectedSessionId) ||
    sessions[0] ||
    (initialIncident
      ? {
          sessionId: initialIncident._id || "SIM-EMERGENCY-01",
          triggerType: initialIncident.severity === "severe" ? "fall_confirmed" : "manual_sos",
          status: initialIncident.status || "active",
          location: initialIncident.location || { latitude: 20.30852, longitude: 85.84646 },
          deviceId: initialIncident.deviceId || "TG-ESP32-S3",
          userId: { username: "rahul_hikes", phoneNumber: "+91-9876543210" },
        }
      : null);

  const handleJoin = async () => {
    if (!currentSession?.sessionId) return;
    setActionBusy(true);
    try {
      await emergencyApi.joinSession(currentSession.sessionId);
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
    try {
      await emergencyApi.updateStatus(
        currentSession.sessionId,
        "escalated",
        "SAR helicopter unit dispatched to GPS coordinates",
      );
      await fetchActiveSessions();
    } catch (err) {
      setErrorMsg(err.message || "Failed to escalate incident");
    } finally {
      setActionBusy(false);
    }
  };

  const handleResolve = async () => {
    if (!currentSession?.sessionId) return;
    setActionBusy(true);
    try {
      await emergencyApi.updateStatus(
        currentSession.sessionId,
        "resolved",
        "Hiker assisted and cleared by rescue responder",
      );
      await fetchActiveSessions();
    } catch (err) {
      setErrorMsg(err.message || "Failed to resolve incident");
    } finally {
      setActionBusy(false);
    }
  };

  const isSevere = currentSession?.triggerType === "fall_confirmed";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Active Rescue Missions Dispatch Console"
      data-lenis-prevent="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 backdrop-blur-md bg-black/75 animate-fadeIn"
    >
      <div
        data-lenis-prevent="true"
        className="relative flex w-[900px] max-w-[96vw] max-h-[92vh] flex-col rounded-2xl border border-white/10 bg-[var(--brand-navy-deep)] text-white shadow-[0_24px_64px_oklch(0_0_0/0.7)] overflow-hidden"
      >
        {/* Header Strip */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-4 py-3 bg-[var(--brand-navy)]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border-[1.5px] border-teal-500/40 bg-teal-500/15 text-[var(--brand-teal)]">
              <PiWarningCircle className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-sans text-sm sm:text-base font-bold tracking-tight text-white">
                  Rescue Operations & Dispatch Queue
                </h2>
                <span className="rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.2 font-mono text-[9px] font-bold text-rose-400">
                  {sessions.length || (initialIncident ? 1 : 0)} ACTIVE INCIDENT
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-mono">
                Fail-Closed Session Coordination · Ed25519 Cryptographic Link
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchActiveSessions}
              disabled={loading}
              title="Refresh queue"
              className="flex h-7 w-7 items-center justify-center rounded-[var(--btn-radius)] border border-transparent bg-transparent text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <PiArrowsClockwise className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close modal"
              className="flex h-7 w-7 items-center justify-center rounded-[var(--btn-radius)] border border-transparent bg-transparent text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <PiX className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content Body: Left Sessions List + Right Detail/Risk Breakdown */}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row overflow-hidden">
          {/* Left Sessions Sidebar List */}
          <div className="w-full md:w-[300px] shrink-0 border-b md:border-b-0 md:border-r border-white/[0.08] p-3 overflow-y-auto space-y-2 bg-black/15">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-2">
              Trail Incidents Queue
            </div>

            {sessions.length === 0 && !initialIncident ? (
              <div className="p-4 text-center text-xs text-slate-400 font-mono">
                No active emergency missions reported. All trails nominal.
              </div>
            ) : (
              (sessions.length > 0 ? sessions : [currentSession]).map((s) => {
                const isSelected = s?.sessionId === selectedSessionId;
                const statusColor =
                  s?.status === "escalated"
                    ? "oklch(0.65 0.22 25)"
                    : "oklch(0.75 0.18 70)";
                return (
                  <button
                    key={s?.sessionId}
                    type="button"
                    onClick={() => setSelectedSessionId(s?.sessionId)}
                    className={`w-full text-left rounded-xl p-3 border transition-all ${
                      isSelected
                        ? "border-teal-500/40 bg-teal-500/10 shadow-[0_0_12px_oklch(0.85_0.16_175/0.15)]"
                        : "border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white truncate">
                        {s?.userId?.username || "Hiker in Distress"}
                      </span>
                      <span
                        className="rounded px-1.5 py-0.2 font-mono text-[9px] font-bold uppercase border"
                        style={{
                          color: statusColor,
                          borderColor: statusColor,
                          background: `${statusColor} / 0.15`,
                        }}
                      >
                        {s?.status || "active"}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center gap-1.5 text-[10px] font-mono text-slate-400">
                      <PiMapPin className="h-3 w-3 text-teal-400 shrink-0" />
                      <span className="truncate">
                        {s?.location?.latitude?.toFixed(4)}, {s?.location?.longitude?.toFixed(4)}
                      </span>
                    </div>

                    <div className="mt-1 text-[9px] font-mono text-teal-300/80 uppercase">
                      Trigger: {s?.triggerType?.replace("_", " ") || "Fall Detected"}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Detail Pane */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {errorMsg && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/15 p-2.5 text-xs text-rose-300 font-mono">
                {errorMsg}
              </div>
            )}

            {currentSession && (
              <>
                {/* Victim Profile & Geolocation Strip */}
                <div className="rounded-xl border border-white/[0.09] bg-[var(--brand-navy-card-bg)] p-3 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
                    <div>
                      <div className="text-sm font-bold text-white">
                        {currentSession.userId?.username || "rahul_hikes"}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[10px] font-mono text-slate-400">
                        <span>Device: {currentSession.deviceId}</span>
                        <span>·</span>
                        <span className="flex items-center gap-1 text-teal-300">
                          <PiPhone className="h-3 w-3" />
                          {currentSession.userId?.phoneNumber || "+91-9876543210"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 rounded-lg border border-teal-500/30 bg-teal-500/10 px-2.5 py-1 font-mono text-xs text-teal-300">
                      <PiMapPin className="h-4 w-4 text-teal-400" />
                      <span>
                        WGS84: {currentSession.location?.latitude?.toFixed(5)},{" "}
                        {currentSession.location?.longitude?.toFixed(5)}
                      </span>
                    </div>
                  </div>

                  {/* Rescue Dispatch Actions Bar */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={handleJoin}
                      className="flex items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] border-teal-400 bg-transparent px-3 py-1.5 font-mono text-xs font-bold text-teal-300 hover:bg-teal-400 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      <PiUserPlus className="h-3.5 w-3.5" />
                      <span>Join as Responder</span>
                    </button>

                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={handleEscalate}
                      className="flex items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] border-rose-500 bg-rose-500 px-3 py-1.5 font-mono text-xs font-bold text-white hover:bg-transparent hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <PiAirplaneTilt className="h-3.5 w-3.5" />
                      <span>Dispatch Air SAR</span>
                    </button>

                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={handleResolve}
                      className="flex items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] border-emerald-400 bg-transparent px-3 py-1.5 font-mono text-xs font-bold text-emerald-300 hover:bg-emerald-400 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      <PiChecks className="h-3.5 w-3.5" />
                      <span>Mark Resolved</span>
                    </button>
                  </div>
                </div>

                {/* Kinematic Risk Factor Breakdown Component */}
                <KinematicRiskBreakdown
                  riskData={currentSession.initialRisk || null}
                  isSevere={isSevere}
                />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
