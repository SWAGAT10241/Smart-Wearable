import {
  IoPulseOutline,
  IoTimeOutline,
  IoSettingsOutline,
  IoInformationCircleOutline,
} from "react-icons/io5";
import { NavLink } from "react-router-dom";

const ITEMS = [
  { to: "/dashboard", label: "Dashboard", Icon: IoPulseOutline },
  { to: "/history", label: "History", Icon: IoTimeOutline },
  { to: "/settings", label: "Settings", Icon: IoSettingsOutline },
  { to: "/about", label: "About", Icon: IoInformationCircleOutline },
];

export default function MobileNav() {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-default)] bg-[var(--surface-card)]/95 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(15,23,42,0.06)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto flex h-16 max-w-md items-center justify-between gap-1">
        {ITEMS.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] transition ${
                isActive
                  ? "bg-[var(--surface-accent)] font-semibold text-[var(--text-accent)]"
                  : "font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
              }`
            }
          >
            <Icon aria-hidden="true" size={20} />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
