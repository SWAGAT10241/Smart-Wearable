/**
 * Predictive Route Prefetcher for TrailGuard
 * Preloads dynamic route bundles on hover, touch, or focus to ensure 0ms navigation latency.
 * Designed as a leaf module with an inversion-of-control registry to guarantee zero circular dependencies.
 */

const routeLoaders = new Map();
const prefetchedRoutes = new Set();

/**
 * Register a loader function for a route path (called from App root).
 * @param {string} path - Target route path, e.g. "/dashboard"
 * @param {() => Promise<any>} loader - Dynamic import factory
 */
export function registerRouteLoader(path, loader) {
  if (path && typeof loader === "function") {
    routeLoaders.set(path, loader);
  }
}

/**
 * Register multiple route loaders at once.
 * @param {Record<string, () => Promise<any>>} loadersMap
 */
export function registerRouteLoaders(loadersMap) {
  if (loadersMap && typeof loadersMap === "object") {
    for (const [path, loader] of Object.entries(loadersMap)) {
      registerRouteLoader(path, loader);
    }
  }
}

/**
 * Prefetch a route bundle if registered and not already loaded or in progress.
 * @param {string} path - Target route path, e.g. "/dashboard"
 */
export function prefetchRoute(path) {
  if (!path || typeof path !== "string") return;
  const cleanPath = path.split("?")[0].split("#")[0];

  if (prefetchedRoutes.has(cleanPath)) return;

  const loader = routeLoaders.get(cleanPath);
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
