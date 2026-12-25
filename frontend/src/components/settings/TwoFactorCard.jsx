import { useState } from "react";
import { TbShieldLock } from "react-icons/tb";
import Button from "../auth/Button";
import { authApi } from "../../lib/apiClient";

export default function TwoFactorCard({ initialEnabled = false, cardStyle = "" }) {
  const [enabled, setEnabled] = useState(Boolean(initialEnabled));
  const [setupData, setSetupData] = useState(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const handleStartSetup = async () => {
    setBusy(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const result = await authApi.setupTwoFactor();
      setSetupData(result);
      setCode("");
    } catch (err) {
      setErrorMessage(err?.message || "Could not start two-factor setup.");
    } finally {
      setBusy(false);
    }
  };

  const handleEnable = async (e) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      setErrorMessage("Enter a valid 6-digit authenticator code.");
      return;
    }

    setBusy(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      await authApi.enableTwoFactor(trimmed);
      setEnabled(true);
      setSetupData(null);
      setCode("");
      setStatusMessage("Two-factor authentication is now enabled.");
    } catch (err) {
      setErrorMessage(err?.message || "Verification failed. Check the code and retry.");
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async (e) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      setErrorMessage("Enter your current 6-digit code to disable 2FA.");
      return;
    }

    setBusy(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      await authApi.disableTwoFactor(trimmed);
      setEnabled(false);
      setCode("");
      setStatusMessage("Two-factor authentication has been disabled.");
    } catch (err) {
      setErrorMessage(err?.message || "Could not disable two-factor authentication.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={cardStyle}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-success)] bg-[var(--surface-accent)] text-[var(--action-primary)]">
            <TbShieldLock className="h-4 w-4" strokeWidth={1.85} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--color-text)]">
              Two-Factor Authentication (TOTP)
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Protect your account with a 6-digit authenticator app code
            </p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${
            enabled
              ? "border-[var(--border-success)] bg-[var(--surface-accent)] text-[var(--text-success)]"
              : "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]"
          }`}
        >
          {enabled ? "ENABLED" : "OFF"}
        </span>
      </div>

      {statusMessage && (
        <p
          role="status"
          className="mb-3 rounded-[var(--radius-sm)] border border-[var(--border-success)] bg-[var(--surface-accent)] px-3 py-2 text-xs font-medium text-[var(--text-success)]"
        >
          {statusMessage}
        </p>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="mb-3 rounded-[var(--radius-sm)] border border-[var(--border-error)] bg-[var(--surface-error)] px-3 py-2 text-xs font-medium text-[var(--text-error)]"
        >
          {errorMessage}
        </p>
      )}

      {!enabled && !setupData && (
        <Button
          type="button"
          onClick={handleStartSetup}
          disabled={busy}
          className="w-full sm:w-auto"
        >
          {busy ? "Preparing..." : "Enable 2FA"}
        </Button>
      )}

      {!enabled && setupData && (
        <form onSubmit={handleEnable} className="space-y-3">
          <div className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-elevated)] p-3 text-xs text-[var(--text-secondary)]">
            <p className="font-semibold text-[var(--text-primary)]">
              Add this setup key to Google Authenticator, 1Password, or Apple Passwords:
            </p>
            <code className="mt-1.5 block break-all rounded-[var(--radius-xs)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono text-xs font-semibold text-[var(--text-primary)]">
              {setupData.secret}
            </code>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="6-digit code"
              aria-label="6-digit authenticator verification code"
              className="h-10 rounded-[var(--input-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--action-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--action-primary)]/20"
            />
            <Button type="submit" disabled={busy}>
              {busy ? "Verifying..." : "Confirm & Enable"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setSetupData(null);
                setCode("");
                setErrorMessage("");
              }}
              disabled={busy}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {enabled && (
        <form onSubmit={handleDisable} className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="6-digit code"
            aria-label="6-digit code to disable 2FA"
            className="h-10 rounded-[var(--input-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--border-error)] focus:outline-none focus:ring-2 focus:ring-[var(--border-error)]/20"
          />
          <Button type="submit" variant="danger" disabled={busy}>
            {busy ? "Disabling..." : "Disable 2FA"}
          </Button>
        </form>
      )}
    </section>
  );
}
