export const SW_UPDATE_EVENT = "trailguard:sw-update";

let pendingRegistration = null;

export function getPendingSwUpdate() {
  return pendingRegistration;
}

export function clearPendingSwUpdate() {
  pendingRegistration = null;
}

function notifySwUpdate(registration) {
  pendingRegistration = registration;
  window.dispatchEvent(
    new CustomEvent(SW_UPDATE_EVENT, {
      detail: { registration },
    }),
  );
}

/**
 * Service Worker Registration for TrailGuard PWA.
 * Only registers in production builds; clears stale service workers during Vite dev.
 */
export function registerServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return;
  }

  if (!import.meta.env.PROD) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => registration.unregister());
    }).catch(() => {});
    return;
  }

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        if (registration.waiting && navigator.serviceWorker.controller) {
          notifySwUpdate(registration);
        }
        registration.addEventListener("updatefound", () => {
          const installingWorker = registration.installing;
          if (installingWorker) {
            installingWorker.addEventListener("statechange", () => {
              if (
                installingWorker.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                notifySwUpdate(registration);
              }
            });
          }
        });
      })
      .catch((error) => {
        console.warn("[PWA] Service Worker registration failed:", error);
      });
  });
}
