import { Link } from "react-router-dom";
import { TbLogout, TbMoon, TbSearch, TbShieldCheck, TbSun } from "react-icons/tb";
import Sidebar from "../Sidebar";
import MobileNav from "./MobileNav";
import OfflineBanner from "../common/OfflineBanner";
import OnboardingTour from "../common/OnboardingTour";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";

export default function AppLayout({ children }) {
  const theme = useTheme({ optional: true });
  const auth = useAuth({ optional: true });
  const isDark = Boolean(theme?.isDark);
  const toggleTheme = theme?.toggleTheme;
  const logout = auth?.logout;

  const openGlobalSearch = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("trailguard:open-search"));
    }
  };

  return (
    <div className="relative flex min-h-svh bg-[var(--color-bg)] text-[var(--color-text)] transition-colors duration-200">
      {/* Topographic Elevation Mesh Canvas */}
      <div
        className="pointer-events-none fixed inset-0 z-0 tg-topographic-mesh"
        aria-hidden="true"
      />

      <Sidebar />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Compact Mobile Utility Header (visible < lg where Sidebar is hidden) */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-[var(--border-default)] bg-[var(--surface-card)]/95 px-3 py-2 backdrop-blur-md lg:hidden">
          <Link
            to="/dashboard"
            className="flex min-h-11 items-center gap-2 font-sans text-sm font-bold tracking-tight text-[var(--color-text)]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-md)] border border-teal-500/35 bg-teal-500/15 text-teal-700 dark:text-teal-400">
              <TbShieldCheck className="h-4 w-4" strokeWidth={2} />
            </span>
            <span>TrailGuard</span>
          </Link>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={openGlobalSearch}
              aria-label="Open command search"
              title="Search (⌘K)"
              className="group flex h-11 w-11 items-center justify-center rounded-[var(--btn-radius)] text-[var(--color-text-secondary)] transition-[color,background-color,transform,scale] duration-120 active:scale-x-[1.03] active:scale-y-[0.96] hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] cursor-pointer"
            >
              <TbSearch className="h-4.5 w-4.5 transition-[transform,scale] duration-150 group-hover:scale-105" strokeWidth={1.85} />
            </button>
            {toggleTheme && (
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Switch to Light Theme" : "Switch to Dark Theme"}
                title={isDark ? "Switch to Light Theme" : "Switch to Dark Theme"}
                className="flex h-11 w-11 items-center justify-center rounded-[var(--btn-radius)] text-[var(--color-text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] cursor-pointer"
              >
                {isDark ? (
                  <TbSun className="h-4.5 w-4.5" strokeWidth={1.85} />
                ) : (
                  <TbMoon className="h-4.5 w-4.5" strokeWidth={1.85} />
                )}
              </button>
            )}
            {logout && (
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                title="Sign out"
                className="flex h-11 w-11 items-center justify-center rounded-[var(--btn-radius)] text-[var(--color-text-secondary)] hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
              >
                <TbLogout className="h-4.5 w-4.5" strokeWidth={1.85} />
              </button>
            )}
          </div>
        </div>

        <main className="flex min-w-0 flex-1 flex-col gap-[var(--page-section-gap)] p-[var(--page-padding-mobile)] pb-[calc(var(--mobile-nav-height)+var(--space-4))] sm:p-[var(--page-padding-tablet)] sm:pb-[calc(var(--mobile-nav-height)+var(--space-5))] lg:p-[var(--page-padding-desktop)]">
          <OfflineBanner />
          {children}
        </main>
      </div>
      <MobileNav />
      <OnboardingTour />
    </div>
  );
}
