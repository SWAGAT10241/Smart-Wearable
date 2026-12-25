import { useEffect, useRef, useState } from "react";
import {
  TbAlertTriangle,
  TbCheck,
  TbCircleCheck,
  TbCopy,
  TbExternalLink,
  TbShieldCheck,
  TbShieldLock,
} from "react-icons/tb";
import Button from "../auth/Button";
import { authApi } from "../../lib/apiClient";

export default function TwoFactorCard({ initialEnabled = false, cardStyle = "" }) {
  const [enabled, setEnabled] = useState(Boolean(initialEnabled));
  const [setupData, setSetupData] = useState(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopySecret = async () => {
    if (!setupData?.secret) return;
    try {
      await navigator.clipboard.writeText(setupData.secret);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMessage("Could not copy key automatically. Select and copy it manually.");
    }
  };

  const handleStartSetup = async () => {
    setBusy(true);
    setErrorMessage("");
    setStatusMessage("");
    setCopied(false);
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
      setCopied(false);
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

  const handleCancelSetup = () => {
    setSetupData(null);
    setCode("");
    setCopied(false);
    setErrorMessage("");
  };

  return (
    <section className={cardStyle} aria-labelledby="two-factor-heading">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border ${
              enabled
                ? "border-[var(--border-success)] bg-[var(--surface-accent)] text-[var(--text-success)]"
                : "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]"
            }`}
          >
            {enabled ? (
              <TbShieldCheck className="h-4.5 w-4.5" strokeWidth={1.85} />
            ) : (
              <TbShieldLock className="h-4.5 w-4.5" strokeWidth={1.85} />
            )}
          </div>
          <div>
            <h2
              id="two-factor-heading"
              className="text-base font-bold text-[var(--text-primary)] leading-snug"
            >
              Two-Factor Authentication (TOTP)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)] leading-relaxed">
              Protect your account with a time-based 6-digit authenticator code
            </p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wide ${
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
          className="mb-4 flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-success)] bg-[var(--surface-accent)] px-3 py-2 text-xs font-medium text-[var(--text-success)]"
        >
          <TbCircleCheck className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{statusMessage}</span>
        </p>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-error)] bg-[var(--surface-error)] px-3 py-2 text-xs font-medium text-[var(--text-error)]"
        >
          <TbAlertTriangle className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{errorMessage}</span>
        </p>
      )}

      {!enabled && !setupData && (
        <div className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Adds a second verification step at sign-in using Google Authenticator, 1Password, Authy, or Apple Passwords.
          </p>
          <Button
            type="button"
            onClick={handleStartSetup}
            disabled={busy}
            className="w-full sm:w-auto"
          >
            {busy ? "Preparing..." : "Enable 2FA"}
          </Button>
        </div>
      )}

      {!enabled && setupData && (
        <form onSubmit={handleEnable} className="space-y-4">
          <div className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-elevated)] p-4">
            <div className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--surface-card)] font-mono text-[11px] font-bold text-[var(--text-primary)] border border-[var(--border-default)]">
                1
              </span>
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Add this setup key to your authenticator app
                </p>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <code className="block flex-1 break-all rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-2 font-mono text-xs font-semibold tracking-[0.14em] text-[var(--text-primary)] select-all">
                    {setupData.secret}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopySecret}
                    className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
                    aria-label={copied ? "Setup key copied" : "Copy setup key"}
                  >
                    {copied ? (
                      <>
                        <TbCheck className="h-3.5 w-3.5 text-[var(--text-success)]" strokeWidth={2.2} />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <TbCopy className="h-3.5 w-3.5" strokeWidth={1.9} />
                        <span>Copy key</span>
                      </>
                    )}
                  </button>
                </div>
                {setupData.otpauthUri && (
                  <a
                    href={setupData.otpauthUri}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--action-primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] rounded-[var(--radius-xs)]"
                  >
                    <TbExternalLink className="h-3.5 w-3.5" strokeWidth={1.9} />
                    <span>Open in authenticator app</span>
                  </a>
                )}
              </div>
            </div>

            <div className="border-t border-[var(--border-default)] pt-3">
              <div className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--surface-card)] font-mono text-[11px] font-bold text-[var(--text-primary)] border border-[var(--border-default)]">
                  2
                </span>
                <div className="flex-1 space-y-2.5">
                  <label
                    htmlFor="totp-enable-code"
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Enter the 6-digit code shown in your app
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      id="totp-enable-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                      placeholder="000000"
                      aria-label="6-digit authenticator verification code"
                      aria-invalid={Boolean(errorMessage)}
                      className="h-10 w-full sm:w-40 rounded-[var(--input-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 text-center font-mono text-sm font-semibold tracking-[0.25em] tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--action-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--action-primary)]/20"
                    />
                    <Button type="submit" disabled={busy}>
                      {busy ? "Verifying..." : "Confirm & Enable"}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleCancelSetup}
                      disabled={busy}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      )}

      {enabled && (
        <div className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Your account is protected by TOTP verification. To turn it off, confirm with a current 6-digit code from your authenticator app.
          </p>
          <form
            onSubmit={handleDisable}
            className="flex flex-col gap-2 border-t border-[var(--border-default)] pt-4 sm:flex-row sm:items-center"
          >
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="000000"
              aria-label="6-digit code to disable 2FA"
              aria-invalid={Boolean(errorMessage)}
              className="h-10 w-full sm:w-40 rounded-[var(--input-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 text-center font-mono text-sm font-semibold tracking-[0.25em] tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-error)] focus:outline-none focus:ring-2 focus:ring-[var(--border-error)]/20"
            />
            <Button type="submit" variant="danger" disabled={busy} className="w-full sm:w-auto">
              {busy ? "Disabling..." : "Disable 2FA"}
            </Button>
          </form>
        </div>
      )}
    </section>
  );
}
