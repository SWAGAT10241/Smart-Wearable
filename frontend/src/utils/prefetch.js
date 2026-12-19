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
 * Check whether background prefetching is safe for the current network.
 * Skips prefetching when Data Saver is enabled or on 2G/slow-2G links.
 */
export function shouldPrefetch() {
  if (typeof navigator === "undefined") return true;
  const conn = navigator.connection;
  if (!conn) return true;
  if (conn.saveData) return false;
  if (conn.effectiveType === "slow-2g" || conn.effectiveType === "2g") {
    return false;
  }
  return true;
}

/**
 * Prefetch a route bundle if registered and not already loaded or in progress.
 * @param {string} path - Target route path, e.g. "/dashboard"
 * @returns {boolean} True if a prefetch was scheduled
 */
export function prefetchRoute(path) {
  if (!path || typeof path !== "string") return false;
  if (!shouldPrefetch()) return false;
  const cleanPath = path.split("?")[0].split("#")[0];

  if (prefetchedRoutes.has(cleanPath)) return false;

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
    return true;
  }
  return false;
}

/**
 * Schedule speculative background prefetching for a list of likely next routes.
 * Respects Data Saver and slow-2G network hints.
 * @param {string[]} paths
 */
export function prefetchRoutes(paths) {
  if (!Array.isArray(paths) || paths.length === 0) return;
  if (!shouldPrefetch()) return;
  for (const path of paths) {
    prefetchRoute(path);
  }
}
