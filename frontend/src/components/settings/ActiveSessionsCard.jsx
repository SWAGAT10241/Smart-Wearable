import { useCallback, useEffect, useState } from "react";
import {
  TbAlertTriangle,
  TbCircleCheck,
  TbDeviceDesktop,
  TbRefresh,
  TbTrash,
} from "react-icons/tb";
import { authApi } from "../../lib/apiClient";
import { formatLocaleDate } from "../../utils/formatters";

function formatShortSessionId(familyId) {
  const value = String(familyId || "").trim();
  if (!value) return "unknown";
  if (value.length <= 12) return value;
  return `${value.slice(0, 8)}...${value.slice(-4)}`;
}

export default function ActiveSessionsCard({ cardStyle = "" }) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pendingFamilyId, setPendingFamilyId] = useState(null);
  const [revokingFamilyId, setRevokingFamilyId] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const loadSessions = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setErrorMessage("");
    try {
      const result = await authApi.listSessions();
      setSessions(Array.isArray(result?.sessions) ? result.sessions : []);
    } catch (err) {
      setErrorMessage(err?.message || "Could not load active sessions.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleRevoke = async (familyId) => {
    setRevokingFamilyId(familyId);
    setErrorMessage("");
    setStatusMessage("");
    try {
      await authApi.revokeSession(familyId);
      setSessions((prev) => prev.filter((item) => item.familyId !== familyId));
      setPendingFamilyId(null);
      setStatusMessage("Session revoked.");
    } catch (err) {
      setErrorMessage(err?.message || "Could not revoke this session.");
    } finally {
      setRevokingFamilyId(null);
    }
  };

  return (
    <section className={cardStyle} aria-labelledby="active-sessions-heading">
      <div className="mb-4 px-2 pt-2 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-(--radius-md) border border-(--border-default) bg-(--surface-elevated) text-(--text-secondary)">
            <TbDeviceDesktop className="h-4.5 w-4.5" strokeWidth={1.85} />
          </div>
          <div>
            <h2
              id="active-sessions-heading"
              className="text-base font-bold leading-snug text-(--text-primary)"
            >
              Active Logged-In Devices
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-(--text-secondary)">
              Review active refresh-token sessions and revoke any unrecognized device
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => loadSessions({ silent: true })}
          disabled={loading || refreshing}
          aria-label="Refresh active sessions"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-(--btn-radius-sm) border border-(--border-default) bg-(--surface-elevated) px-2.5 py-1.5 text-xs font-medium text-(--text-secondary) transition-colors hover:text-(--text-primary) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) disabled:cursor-not-allowed disabled:opacity-60"
        >
          <TbRefresh
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            strokeWidth={2}
          />
          <span>Refresh</span>
        </button>
      </div>

      {statusMessage && (
        <p
          role="status"
          className="mb-4 flex items-center gap-2 rounded-(--radius-md) border border-(--border-success) bg-(--surface-accent) px-3 py-2 text-xs font-medium text-(--text-success)"
        >
          <TbCircleCheck className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{statusMessage}</span>
        </p>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-(--radius-md) border border-(--border-error) bg-(--surface-error) px-3 py-2 text-xs font-medium text-(--text-error)"
        >
          <TbAlertTriangle className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{errorMessage}</span>
        </p>
      )}

      {loading ? (
        <p role="status" className="text-xs text-(--text-secondary)">
          Loading active sessions...
        </p>
      ) : sessions.length === 0 ? (
        <p className="rounded-(--radius-md) border border-(--border-default) bg-(--surface-elevated) px-3 py-3 text-xs text-(--text-secondary)">
          No active refresh-token sessions found for this account.
        </p>
      ) : (
        <ul className="space-y-2.5" aria-label="Active sessions list">
          {sessions.map((session) => {
            const id = session.familyId;
            const isConfirming = pendingFamilyId === id;
            const isRevoking = revokingFamilyId === id;

            return (
              <li
                key={id}
                className="flex flex-col gap-3 tg-concentric-tile border-(--border-default) bg-(--surface-elevated) px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-(--text-primary)">
                    Session {formatShortSessionId(id)}
                  </p>
                  <p className="mt-1 text-xs text-(--text-secondary)">
                    Last active: {formatLocaleDate(session.lastActiveAt || session.createdAt)} ·
                    Expires: {formatLocaleDate(session.expiresAt)}
                  </p>
                </div>

                {isConfirming ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRevoke(id)}
                      disabled={isRevoking}
                      className="rounded-(--btn-radius-sm) border border-(--border-error) bg-(--surface-error) px-2.5 py-1.5 text-xs font-semibold text-(--text-error) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) disabled:opacity-60"
                    >
                      {isRevoking ? "Revoking..." : "Confirm revoke"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingFamilyId(null)}
                      disabled={isRevoking}
                      className="rounded-(--btn-radius-sm) border border-(--border-default) px-2.5 py-1.5 text-xs font-medium text-(--text-secondary) hover:text-(--text-primary) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary)"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPendingFamilyId(id)}
                    aria-label={`Revoke session ${formatShortSessionId(id)}`}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-(--btn-radius-sm) border border-(--border-default) px-2.5 py-1.5 text-xs font-medium text-(--text-secondary) transition-colors hover:border-(--border-error) hover:text-(--text-error) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary)"
                  >
                    <TbTrash className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Revoke</span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
