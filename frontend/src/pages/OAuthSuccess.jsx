import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { saveToken } from '../lib/apiClient';
import { useAuth } from '../context/AuthContext';
import { isProfileComplete } from '../lib/profileCompletion';
import ErrorMessage from '../components/common/ErrorMessage';

const OAUTH_STEPS = [
  { id: 'token', label: 'Verifying token', pct: 35 },
  { id: 'profile', label: 'Syncing operator profile', pct: 72 },
  { id: 'ready', label: 'Opening TrailGuard workspace', pct: 100 },
];

// Handles the redirect from GET /api/auth/google/callback, which sends the
// browser to `${CLIENT_URL}/oauth-success?token=...` (plus metadata query
// params, depending on backend implementation).
export default function OAuthSuccess() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [stepIndex, setStepIndex] = useState(0);
  const [authError, setAuthError] = useState(null);

  const completeSignIn = useCallback(async () => {
    const token = params.get('token');
    if (!token) {
      navigate('/login', { replace: true });
      return;
    }

    setAuthError(null);
    setStepIndex(0);
    saveToken(token);

    try {
      setStepIndex(1);
      const nextUser = await refreshUser();
      setStepIndex(2);
      navigate(isProfileComplete(nextUser) ? '/dashboard' : '/complete-profile', { replace: true });
    } catch (err) {
      setAuthError(err?.message || 'Unable to confirm your Google account right now.');
    }
  }, [navigate, params, refreshUser]);

  useEffect(() => {
    completeSignIn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentStep = OAUTH_STEPS[stepIndex] || OAUTH_STEPS[0];

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-4 text-center">
      {authError ? (
        <div className="w-full max-w-md space-y-4">
          <ErrorMessage
            title="Google sign-in interrupted"
            message={authError}
            onRetry={completeSignIn}
          />
          <Link
            to="/login"
            className="inline-block text-xs font-semibold text-[var(--color-text-secondary)] underline underline-offset-4 hover:text-[var(--color-text)]"
          >
            Return to Sign In
          </Link>
        </div>
      ) : (
        <div role="status" className="flex w-full max-w-sm flex-col items-center gap-4">
          <div className="relative h-16 w-16">
            <svg width="64" height="64" viewBox="0 0 72 72" className="animate-spin [animation-duration:1s]" style={{ transformOrigin: '50% 50%' }}>
              <circle cx="36" cy="36" r="33" fill="none" stroke="var(--border-default)" strokeWidth="5" />
              <circle
                cx="36" cy="36" r="33" fill="none"
                stroke="var(--action-primary)" strokeWidth="5" strokeLinecap="round"
                strokeDasharray="207" strokeDashoffset="90"
              />
            </svg>
            <span className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--color-text)]" />
          </div>

          <div className="space-y-1">
            <h1 className="m-0 text-xl font-semibold text-[var(--color-text)]">Signing you in…</h1>
            <p className="m-0 text-sm text-[var(--color-text-secondary)]">{currentStep.label}</p>
          </div>

          {/* Determinate Step Progress Bar */}
          <div className="w-full space-y-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
              <div
                className="h-full rounded-full bg-[var(--action-primary)] transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ width: `${currentStep.pct}%` }}
              />
            </div>
            <div className="flex justify-between font-mono text-[10px] text-[var(--color-text-muted)]">
              <span>Step {stepIndex + 1} of {OAUTH_STEPS.length}</span>
              <span>{currentStep.pct}%</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
