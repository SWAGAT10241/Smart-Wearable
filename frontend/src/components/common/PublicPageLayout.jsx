import { Link } from "react-router-dom";
import { PiArrowLeft, PiMoon, PiSun } from "react-icons/pi";
import { useTheme } from "../../context/ThemeContext";
import { prefetchRoute } from "../../utils/prefetch";

/**
 * Shared accessible page shell for public TrailGuard pages (/privacy, /terms,
 * /compliance, /contact, /pilot, /pricing) with guaranteed Light/Dark contrast.
 */
export default function PublicPageLayout({ children, maxWidth = "max-w-3xl" }) {
  let themeState = { isDark: true, toggleTheme: () => {} };
  try {
    const ctx = useTheme();
    if (ctx) themeState = ctx;
  } catch {
    // Allow isolated test rendering without ThemeProvider
  }
  const { isDark, toggleTheme } = themeState;

  return (
    <div className="min-h-svh bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors duration-200">
      <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--surface-canvas)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-3 text-xs font-medium">
            <Link
              to="/"
              viewTransition
              onMouseEnter={() => prefetchRoute("/")}
              className="inline-flex min-h-11 sm:min-h-0 shrink-0 items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--border-strong)] bg-transparent px-2.5 sm:px-3 py-1.5 font-semibold text-[var(--text-primary)] transition-[color,background-color,border-color,transform] active:scale-[0.98] hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
            >
              <PiArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <nav aria-label="Public page links" className="flex items-center gap-1 sm:gap-3 overflow-x-auto">
              <Link
                to="/docs"
                viewTransition
                onMouseEnter={() => prefetchRoute("/docs")}
                className="inline-flex min-h-11 sm:min-h-0 items-center whitespace-nowrap rounded-[var(--radius-xs)] px-1.5 py-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--action-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
              >
                Docs
              </Link>
              <Link
                to="/privacy"
                viewTransition
                onMouseEnter={() => prefetchRoute("/privacy")}
                className="inline-flex min-h-11 sm:min-h-0 items-center whitespace-nowrap rounded-[var(--radius-xs)] px-1.5 py-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--action-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
              >
                Privacy
              </Link>
              <Link
                to="/compliance"
                viewTransition
                onMouseEnter={() => prefetchRoute("/compliance")}
                className="inline-flex min-h-11 sm:min-h-0 items-center whitespace-nowrap rounded-[var(--radius-xs)] px-1.5 py-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--action-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
              >
                Compliance
              </Link>
            </nav>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Light Mode, switch theme" : "Dark Mode, switch theme"}
            className="inline-flex min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 justify-center shrink-0 items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--border-strong)] bg-transparent px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] cursor-pointer transition-[color,background-color,border-color,transform] active:scale-[0.98] hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
          >
            {isDark ? (
              <>
                <PiSun className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Light Mode</span>
              </>
            ) : (
              <>
                <PiMoon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Dark Mode</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main className={`mx-auto ${maxWidth} px-4 py-12 sm:px-6 sm:py-16`}>
        {typeof children === "function" ? children({ isDark }) : children}
      </main>
    </div>
  );
}
