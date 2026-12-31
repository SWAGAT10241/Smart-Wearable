import { TbActivityHeartbeat, TbClock, TbInfoCircle, TbSettings } from "react-icons/tb";
import { NavLink } from "react-router-dom";
import { prefetchRoute } from "../../utils/prefetch";

const items = [
  { to: "/dashboard", label: "Dashboard", Icon: TbActivityHeartbeat },
  { to: "/history", label: "History", Icon: TbClock },
  { to: "/settings", label: "Settings", Icon: TbSettings },
  { to: "/about", label: "About", Icon: TbInfoCircle },
];

export default function MobileNav() {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-40 flex h-[var(--mobile-nav-height)] items-center justify-around border-t border-[var(--color-border)] bg-[var(--color-surface)] px-[var(--space-3)] pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_oklch(0_0_0/0.12)] lg:hidden backdrop-blur-md"
    >
      {items.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          viewTransition
          onMouseEnter={() => prefetchRoute(to)}
          onTouchStart={() => prefetchRoute(to)}
          onFocus={() => prefetchRoute(to)}
          className={({ isActive }) =>
            `relative flex min-h-[48px] min-w-[68px] flex-col items-center justify-center gap-1 rounded-[var(--radius-lg)] px-3 py-1.5 text-xs font-bold transition-[color,background-color,border-color,opacity,transform,box-shadow] duration-200 active:scale-95 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500/70 ${
              isActive
                ? "text-teal-600 dark:text-teal-300 bg-teal-500/10 shadow-xs"
                : "text-[var(--color-text-secondary)] hover:text-[var(--color-text)] hover:bg-slate-500/5"
            }`
          }
        >
          {({ isActive }) => (
            <>
              {/* Active Tab Top Indicator Bar */}
              {isActive && (
                <span
                  className="absolute -top-[1px] inset-x-4 h-[2px] rounded-full"
                  style={{ background: "oklch(0.75 0.16 175)" }}
                />
              )}
              <Icon aria-hidden="true" className="h-5 w-5 shrink-0" strokeWidth={1.85} />
              <span className="font-mono tracking-tight">{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
