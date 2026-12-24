import NotificationBell from "../app/NotificationBell";
import ProfileMenu from "../app/ProfileMenu";

export default function DashboardHeader({ user, selectedDevice, notifications = [] }) {
  const username = user?.username || "there";
  const deviceName =
    selectedDevice?.deviceName ||
    selectedDevice?.name ||
    "TrailGuard Wearable";

  return (
    <header className="flex shrink-0 flex-wrap items-start justify-between gap-3 px-0.5 sm:items-center">
      <div className="min-w-0 flex-1">
        <h1 className="text-pretty text-[22px] font-bold leading-tight tracking-[-0.025em] text-[var(--text-primary)] sm:text-[26px]">
          Welcome back, {username}
        </h1>

        <p className="mt-1 text-sm leading-5 text-[var(--text-secondary)]">
          {selectedDevice
            ? `${deviceName} · Your trail overview for today.`
            : "No device selected yet."}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <NotificationBell notifications={notifications} />
        <ProfileMenu />
      </div>
    </header>
  );
}
