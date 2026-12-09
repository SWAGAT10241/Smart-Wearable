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
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isDark ? "bg-[#070D1B] text-slate-100" : "bg-[#F8FAFC] text-slate-900"
      }`}
    >
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          isDark
            ? "border-slate-800/90 bg-[#070D1B]/95"
            : "border-slate-200 bg-white/95"
        }`}
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
            <Link
              to="/"
              onMouseEnter={() => prefetchRoute("/")}
              className={`inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] px-3 py-1.5 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                isDark
                  ? "border-slate-600 bg-transparent text-slate-100 hover:border-white hover:bg-white hover:text-[#070D1B]"
                  : "border-slate-400 bg-transparent text-slate-900 hover:border-slate-900 hover:bg-slate-900 hover:text-white"
              }`}
            >
              <PiArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <nav aria-label="Public page links" className="flex flex-wrap items-center gap-3">
              <Link
                to="/docs"
                onMouseEnter={() => prefetchRoute("/docs")}
                className={`rounded px-1.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  isDark ? "text-slate-300 hover:text-cyan-300" : "text-slate-700 hover:text-cyan-700"
                }`}
              >
                Docs
              </Link>
              <Link
                to="/privacy"
                onMouseEnter={() => prefetchRoute("/privacy")}
                className={`rounded px-1.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  isDark ? "text-slate-300 hover:text-cyan-300" : "text-slate-700 hover:text-cyan-700"
                }`}
              >
                Privacy
              </Link>
              <Link
                to="/compliance"
                onMouseEnter={() => prefetchRoute("/compliance")}
                className={`rounded px-1.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  isDark ? "text-slate-300 hover:text-cyan-300" : "text-slate-700 hover:text-cyan-700"
                }`}
              >
                Compliance
              </Link>
            </nav>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className={`inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
              isDark
                ? "border-slate-600 bg-transparent text-slate-100 hover:border-white hover:bg-white hover:text-[#070D1B]"
                : "border-slate-400 bg-transparent text-slate-900 hover:border-slate-900 hover:bg-slate-900 hover:text-white"
            }`}
          >
            {isDark ? (
              <>
                <PiSun className="h-3.5 w-3.5" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <PiMoon className="h-3.5 w-3.5" />
                <span>Dark Mode</span>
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
