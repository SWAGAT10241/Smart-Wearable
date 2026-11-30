/**
 * Predictive Route Prefetcher for TrailGuard
 * Preloads dynamic route bundles on hover, touch, or focus to ensure 0ms navigation latency.
 */

const routeLoaders = {
  "/dashboard": () => import("../pages/Dashboard"),
  "/history": () => import("../pages/History"),
  "/settings": () => import("../pages/Settings"),
  "/about": () => import("../pages/About"),
  "/pricing": () => import("../pages/Pricing"),
  "/docs": () => import("../pages/Docs"),
  "/login": () => import("../pages/Login"),
  "/register": () => import("../pages/Register"),
  "/contact": () => import("../pages/Contact"),
  "/privacy": () => import("../pages/Privacy"),
  "/terms": () => import("../pages/Terms"),
  "/pilot": () => import("../pages/Pilot"),
  "/compliance": () => import("../pages/Compliance"),
};

const prefetchedRoutes = new Set();

/**
 * Prefetch a route bundle if not already loaded or in progress.
 * @param {string} path - Target route path, e.g. "/dashboard"
 */
export function prefetchRoute(path) {
  if (!path || typeof path !== "string") return;
  const cleanPath = path.split("?")[0].split("#")[0];

  if (prefetchedRoutes.has(cleanPath)) return;

  const loader = routeLoaders[cleanPath];
  if (loader) {
    prefetchedRoutes.add(cleanPath);

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      window.requestIdleCallback(() => {
        loader().catch(() => {
          prefetchedRoutes.delete(cleanPath);
        });
      });
    } else {
      setTimeout(() => {
        loader().catch(() => {
          prefetchedRoutes.delete(cleanPath);
        });
      }, 50);
    }
  }
}
