import { useEffect, useRef, useState } from "react";
import { IoIosNotificationsOutline } from "react-icons/io";
import { FiAlertTriangle } from "react-icons/fi";

export default function NotificationBell({ notifications = [] }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const hasNotifications = notifications.length > 0;

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={
          hasNotifications
            ? `Notifications, ${notifications.length} unread`
            : "Notifications"
        }
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((prev) => !prev)}
        className={`relative flex h-10 w-10 items-center justify-center rounded-full border transition ${
          open
            ? "border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)]"
            : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-card)] hover:text-[var(--text-primary)]"
        }`}
      >
        <IoIosNotificationsOutline aria-hidden="true" size={24} />

        {hasNotifications && (
          <span className="absolute right-1.5 top-1.5 flex h-2.5 w-2.5">
            <span
              aria-hidden="true"
              className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--status-sos)] opacity-50"
            />
            <span
              aria-hidden="true"
              className="relative inline-flex h-2.5 w-2.5 rounded-full border-2 border-[var(--surface-card)] bg-[var(--status-sos)]"
            />
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-[-64px] top-12 z-50 w-[min(340px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] shadow-[var(--shadow-card-lg)] sm:right-0">
          <div className="flex items-center justify-between border-b border-[var(--border-default)] px-4 py-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Notifications
            </h3>

            {hasNotifications && (
              <span className="rounded-full bg-[var(--surface-error)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-error)]">
                {notifications.length} new
              </span>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-elevated)]">
                <IoIosNotificationsOutline
                  aria-hidden="true"
                  size={22}
                  className="text-[var(--text-muted)]"
                />
              </div>

              <p className="text-sm font-semibold text-[var(--text-primary)]">
                You&apos;re all caught up
              </p>

              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                No new notifications.
              </p>
            </div>
          ) : (
            <ul className="max-h-[360px] list-none overflow-y-auto p-0">
              {notifications.map((notification) => (
                <li
                  key={notification.id}
                  className="border-b border-[var(--border-default)] px-4 py-3 last:border-b-0"
                >
                  <div className="flex gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-error)] text-[var(--text-error)]">
                      <FiAlertTriangle aria-hidden="true" className="text-[17px]" />
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-semibold capitalize text-[var(--text-primary)]">
                        {notification.title}
                      </p>

                      <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
                        {notification.message}
                      </p>

                      {notification.time && (
                        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                          {notification.time}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
