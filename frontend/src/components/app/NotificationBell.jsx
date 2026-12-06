import { useState } from "react";
import { TbAlertTriangle, TbBell } from "react-icons/tb";

export default function NotificationBell({ notifications = [] }) {
  const [open, setOpen] = useState(false);
  const hasNotifications = notifications.length > 0;

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Notifications"
        onClick={() => setOpen((prev) => !prev)}
        className="
          relative flex h-10 w-10 items-center justify-center
          rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--color-surface)] text-[var(--color-text)]
          transition-colors duration-120 hover:border-[var(--color-text)] hover:bg-[var(--color-text)] hover:text-[var(--color-bg)]
        "
      >
        <TbBell size={20} strokeWidth={1.85} />

        {hasNotifications && (
          <span className="absolute right-[7px] top-[6px] inline-flex h-2.5 w-2.5 rounded-full border-2 border-[var(--color-bg)] bg-red-500" />
        )}
      </button>

      {open && (
        <div
          className="
            absolute right-0 top-12 z-50 w-[340px]
            overflow-hidden rounded-[var(--popover-radius)]
            border border-[var(--color-border)]
            bg-[var(--color-surface)]
            shadow-xl
          "
        >
          <div className="flex items-center justify-between border-b border-[var(--color-border)] px-[var(--popover-padding)] py-[var(--space-3)]">
            <h3 className="text-sm font-semibold text-[var(--color-text)]">
              Notifications
            </h3>

            {hasNotifications && (
              <span className="rounded-full bg-red-50 px-2 py-1 text-[var(--font-size-3xs)] font-semibold text-red-600">
                {notifications.length} new
              </span>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-alt)]">
                <TbBell
                  size={20}
                  strokeWidth={1.85}
                  className="text-[var(--color-text-muted)]"
                />
              </div>

              <p className="text-sm font-medium text-[var(--color-text)]">
                You're all caught up
              </p>

              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                No new notifications.
              </p>
            </div>
          ) : (
            <div className="max-h-[360px] overflow-y-auto">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className="
                    border-b border-[var(--color-border)]
                    px-[var(--space-4)] py-[var(--space-3)] transition
                    hover:bg-[var(--color-surface-alt)]
                  "
                >
                  <div className="flex gap-[var(--space-3)]">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-red-500/10 text-red-500">
                      <TbAlertTriangle className="h-5 w-5" strokeWidth={1.85} aria-hidden="true" />
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--color-text)]">
                        {notification.title}
                      </p>

                      <p className="mt-1 text-xs leading-5 text-[var(--color-text-secondary)]">
                        {notification.message}
                      </p>

                      {notification.time && (
                        <p className="mt-1 text-[var(--font-size-3xs)] text-[var(--color-text-muted)]">
                          {notification.time}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
