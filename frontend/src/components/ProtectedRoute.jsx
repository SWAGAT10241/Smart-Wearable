import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { isProfileComplete } from '../lib/profileCompletion';
import LoadingSpinner from './common/LoadingSpinner';

// Dashboard access requires a complete safety profile; this is validated from
// either backend profileComplete or the required contact/safety fields.
export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-svh bg-[var(--color-bg)] text-[var(--color-text)]">
        {/* Instant App-Shell Rail Preview */}
        <aside
          aria-hidden="true"
          className="hidden lg:flex w-[var(--sidebar-width)] shrink-0 flex-col gap-4 border-r border-[var(--color-border)] bg-[var(--brand-navy-deep)] p-4 opacity-90"
        >
          <div className="h-8 w-36 rounded-md bg-white/10" />
          <div className="mt-4 space-y-2.5">
            <div className="h-9 w-full rounded-[var(--btn-radius)] bg-white/10" />
            <div className="h-9 w-full rounded-[var(--btn-radius)] bg-white/5" />
            <div className="h-9 w-full rounded-[var(--btn-radius)] bg-white/5" />
          </div>
        </aside>

        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 text-center">
          <LoadingSpinner size="md" label="Loading…" />
          <p className="text-xs font-medium text-[var(--color-text-secondary)]">
            Verifying operator session and safety profile
          </p>
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!isProfileComplete(user)) return <Navigate to="/complete-profile" replace />;

  return <Outlet />;
}
