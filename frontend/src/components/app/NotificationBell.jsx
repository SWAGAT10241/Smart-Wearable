import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { TbAlertTriangle, TbArrowRight, TbBell } from "react-icons/tb";
import { prefetchRoute } from "../../utils/prefetch";

export default function NotificationBell({ notifications = [] }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const hasNotifications = notifications.length > 0;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
        className="relative flex h-10 w-10 items-center justify-center rounded-[var(--btn-radius)] border border-transparent bg-transparent text-[var(--color-text-secondary)] transition-[color,background-color,transform] duration-120 active:scale-[0.98] hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 cursor-pointer"
      >
        <TbBell size={20} strokeWidth={1.85} />

        {hasNotifications && (
          <span className="absolute right-[7px] top-[6px] inline-flex h-2.5 w-2.5 rounded-full border-2 border-[var(--color-bg)] bg-[var(--action-destructive)]" />
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Recent alert notifications"
          className="absolute right-0 top-12 z-50 w-[min(340px,calc(100vw-2rem))] overflow-hidden rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-default)] px-4 py-3">
            <h3 className="text-sm font-semibold text-[var(--color-text)]">
              Notifications
            </h3>

            {hasNotifications && (
              <span className="rounded-[var(--radius-sm)] border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-rose-700 dark:text-rose-400">
                {notifications.length} new
              </span>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)]">
                <TbBell
                  size={20}
                  strokeWidth={1.85}
                  className="text-[var(--color-text-muted)]"
                />
              </div>

              <p className="text-sm font-medium text-[var(--color-text)]">
                You&apos;re all caught up
              </p>

              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                No new notifications.
              </p>
            </div>
          ) : (
            <div className="max-h-[340px] overflow-y-auto divide-y divide-[var(--border-default)]">
              {notifications.map((notification) => (
                <Link
                  key={notification.id}
                  to="/history"
                  viewTransition
                  onMouseEnter={() => prefetchRoute("/history")}
                  onFocus={() => prefetchRoute("/history")}
                  onTouchStart={() => prefetchRoute("/history")}
                  onClick={() => setOpen(false)}
                  className="flex gap-3 px-4 py-3 transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-500"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400">
                    <TbAlertTriangle
                      className="h-4.5 w-4.5"
                      strokeWidth={1.85}
                      aria-hidden="true"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-[var(--color-text)] truncate">
                      {notification.title}
                    </p>

                    <p className="mt-0.5 text-xs leading-snug text-[var(--color-text-secondary)]">
                      {notification.message}
                    </p>

                    {notification.time && (
                      <p className="mt-1 font-mono text-xs text-[var(--color-text-muted)]">
                        {notification.time}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}

          {hasNotifications && (
            <div className="border-t border-[var(--border-default)] bg-[var(--surface-elevated)]/40 px-4 py-2.5 text-right">
              <Link
                to="/history"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
              >
                <span>View Incident History</span>
                <TbArrowRight className="h-3.5 w-3.5" strokeWidth={1.85} />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
