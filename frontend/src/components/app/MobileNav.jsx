import { TbActivityHeartbeat, TbClock, TbInfoCircle, TbSettings } from "react-icons/tb";
import { NavLink, useLocation } from "react-router-dom";
import { prefetchRoute } from "../../utils/prefetch";

const items = [
  { to: "/dashboard", label: "Dashboard", Icon: TbActivityHeartbeat },
  { to: "/history", label: "History", Icon: TbClock },
  { to: "/settings", label: "Settings", Icon: TbSettings },
  { to: "/about", label: "About", Icon: TbInfoCircle },
];

export default function MobileNav() {
  const { pathname } = useLocation();
  const activeIndex = items.findIndex(
    ({ to }) => pathname === to || pathname.startsWith(`${to}/`),
  );

  return (
    <nav
      aria-label="Primary navigation"
      className="tg-mobile-nav-shell fixed inset-x-0 bottom-0 z-40 h-[var(--mobile-nav-height)] px-2 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="relative grid h-full w-full grid-cols-4 items-center">
        {activeIndex >= 0 && (
          <span
            aria-hidden="true"
            className="tg-nav-pill-thumb pointer-events-none absolute inset-y-2 left-0 w-1/4"
            style={{
              transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
            }}
          >
            <span
              className="absolute -top-[1px] inset-x-4 h-[2px] rounded-full"
              style={{ background: "oklch(0.75 0.16 175)" }}
            />
          </span>
        )}

        {items.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            viewTransition
            onMouseEnter={() => prefetchRoute(to)}
            onTouchStart={() => prefetchRoute(to)}
            onFocus={() => prefetchRoute(to)}
            className={({ isActive }) =>
              `relative z-10 flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-[var(--radius-lg)] px-1 py-1.5 text-[11px] font-bold transition-[color,opacity,transform] duration-200 active:scale-[0.96] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500/70 ${
                isActive
                  ? "text-teal-700 dark:text-teal-300"
                  : "text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
              }`
            }
          >
            <Icon aria-hidden="true" className="h-5 w-5 shrink-0" strokeWidth={1.85} />
            <span className="max-w-full truncate font-mono tracking-tight">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
