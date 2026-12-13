/**
 * Interactive Guided Onboarding Tour state & step definitions for TrailGuard.
 * Mirrors game-style first-visit & returning-operator (30+ days / 1-3 months inactive)
 * walkthroughs using localStorage only (no unnecessary backend calls).
 */

export const TOUR_STORAGE_KEY = "trailguard_onboarding_tour";
export const TOUR_VERSION = 1;
export const INACTIVITY_RETRIGGER_DAYS = 30;
export const INACTIVITY_RETRIGGER_MS = INACTIVITY_RETRIGGER_DAYS * 24 * 60 * 60 * 1000;
export const TOUR_OPEN_EVENT = "trailguard:start-tour";

export const ONBOARDING_STEPS = [
  {
    id: "wearable-status",
    target: "wearable-status",
    badge: "01 · HARDWARE LINK",
    title: "Wearable Status & Battery Link",
    description:
      "Check your paired ESP32-S3 wearable here. Green indicates active BLE or cloud sync; click Pair if no wearable is attached yet.",
    controlHint: "Control: Click Pair or Device Card -> Opens Settings",
    actionLabel: "Open Hardware Settings",
    actionRoute: "/settings?tab=wearables",
  },
  {
    id: "command-search",
    target: "command-search",
    badge: "02 · COMMAND PALETTE",
    title: "Quick Search (⌘K) & Alerts",
    description:
      "Press Cmd+K (or Ctrl+K) anywhere in the console to jump across pages, pair sensors, toggle Light/Dark mode, or inspect alerts.",
    controlHint: "Shortcut: Press ⌘K / Ctrl+K or click Quick Search",
    actionEvent: "trailguard:open-search",
    actionLabel: "Try ⌘K Search",
  },
  {
    id: "vitals-grid",
    target: "vitals-grid",
    badge: "03 · BIOMETRICS",
    title: "Real-Time Vitals & Environment Grid",
    description:
      "Monitor live Heart Rate, Blood SpO2, Ambient Temperature, Humidity, and Barometric Pressure. Click any card to inspect its live chart and stats.",
    controlHint: "Control: Click any sensor card to open its chart modal",
  },
  {
    id: "live-map",
    target: "live-map",
    badge: "04 · GPS & TRAIL",
    title: "Tactical Trail Map & Coordinates",
    description:
      "Track live GNSS location and recent trail breadcrumbs. Re-center anytime, expand the map to fullscreen, or copy exact coordinates for rescuers.",
    controlHint: "Control: Re-center, Expand Map, or Copy Lat/Lng",
  },
  {
    id: "recent-events",
    target: "recent-events",
    badge: "05 · FALL & SOS",
    title: "Incident Monitor & Rescue Triage",
    description:
      "Detected falls (>3.0g impact) and active SOS triggers appear here. Open Triage & Risk to inspect kinematic breakdown or resolve alerts.",
    controlHint: "Control: Click Triage & Risk on any alert",
  },
  {
    id: "navigation-controls",
    target: "navigation-controls",
    badge: "06 · NAVIGATION",
    title: "History, Settings & Anytime Replay",
    description:
      "Use Incident History for 3-view replays (Incidents & Map, Location Data, Telemetry Charts) or Settings for emergency contacts. Replay this guide anytime from the header.",
    controlHint: "Shortcut: Press [ to collapse/expand sidebar",
    actionLabel: "Explore Incident History",
    actionRoute: "/history",
  },
];

function getSafeStorage(storageOverride) {
  if (storageOverride) return storageOverride;
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readTourState(storageOverride) {
  const storage = getSafeStorage(storageOverride);
  if (!storage) return null;
  try {
    const raw = storage.getItem(TOUR_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function writeTourState(nextState, storageOverride) {
  const storage = getSafeStorage(storageOverride);
  if (!storage) return;
  try {
    storage.setItem(TOUR_STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // Ignore private-mode / quota errors gracefully
  }
}

export function shouldAutoStartTour({ user, now = Date.now(), storage } = {}) {
  if (!user) {
    return { shouldStart: false, reason: null };
  }

  const state = readTourState(storage);
  if (!state || state.version !== TOUR_VERSION) {
    return { shouldStart: true, reason: "first_visit" };
  }

  if (!state.completedAt && !state.dismissedAt) {
    return { shouldStart: true, reason: "first_visit" };
  }

  const lastSeenAt = Number(state.lastSeenAt || state.completedAt || state.dismissedAt || 0);
  if (lastSeenAt > 0 && now - lastSeenAt >= INACTIVITY_RETRIGGER_MS) {
    return { shouldStart: true, reason: "returning_inactive" };
  }

  return { shouldStart: false, reason: null };
}

export function markTourActivity(now = Date.now(), storage) {
  const prev = readTourState(storage) || {};
  writeTourState(
    {
      ...prev,
      version: TOUR_VERSION,
      lastSeenAt: now,
    },
    storage,
  );
}

export function completeTour(now = Date.now(), storage) {
  const prev = readTourState(storage) || {};
  writeTourState(
    {
      ...prev,
      version: TOUR_VERSION,
      completedAt: now,
      lastSeenAt: now,
    },
    storage,
  );
}

export function dismissTour(now = Date.now(), storage) {
  const prev = readTourState(storage) || {};
  writeTourState(
    {
      ...prev,
      version: TOUR_VERSION,
      dismissedAt: now,
      lastSeenAt: now,
    },
    storage,
  );
}

export function triggerOnboardingTour(reason = "manual") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(TOUR_OPEN_EVENT, { detail: { reason } }));
}
