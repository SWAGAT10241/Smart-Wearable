/**
 * Per-user Trail Readiness Quests, Safety Check-in Streaks, and Tiered Returning
 * Operator Re-Check logic (pure localStorage state, zero unnecessary backend load).
 */

import { DAY_MS, INACTIVITY_RETRIGGER_DAYS, readTourState } from "./onboardingTour";

export const READINESS_STORAGE_KEY = "trailguard_safety_readiness";
export const READINESS_UPDATED_EVENT = "trailguard:readiness-updated";
export const QUICK_RECHECK_DAYS = 7;

export const SAFETY_MILESTONES = [
  { id: "first_checkin", label: "First Check-In", thresholdType: "totalCheckIns", threshold: 1 },
  { id: "trail_ready", label: "Trail Ready", thresholdType: "readiness", threshold: 100 },
  { id: "streak_3", label: "3-Day Guard", thresholdType: "bestStreak", threshold: 3 },
  { id: "streak_7", label: "7-Day Guard", thresholdType: "bestStreak", threshold: 7 },
];

function getSafeStorage(storageOverride) {
  if (storageOverride) return storageOverride;
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function resolveUserId(userOrId) {
  if (!userOrId) return null;
  if (typeof userOrId === "string") return userOrId;
  return userOrId.id || userOrId._id || null;
}

export function getReadinessStorageKey(userOrId) {
  const userId = resolveUserId(userOrId);
  return userId ? `${READINESS_STORAGE_KEY}:${userId}` : READINESS_STORAGE_KEY;
}

export function toLocalDateKey(now = Date.now()) {
  const d = new Date(now);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function diffCalendarDays(prevKey, nextKey) {
  if (!prevKey || !nextKey) return null;
  const [py, pm, pd] = prevKey.split("-").map(Number);
  const [ny, nm, nd] = nextKey.split("-").map(Number);
  if (!py || !pm || !pd || !ny || !nm || !nd) return null;
  const prevUtc = Date.UTC(py, pm - 1, pd);
  const nextUtc = Date.UTC(ny, nm - 1, nd);
  return Math.round((nextUtc - prevUtc) / DAY_MS);
}

export function readReadinessState(storageOverride, userOrId = null) {
  const storage = getSafeStorage(storageOverride);
  if (!storage) return null;
  try {
    const raw = storage.getItem(getReadinessStorageKey(userOrId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function writeReadinessState(nextState, storageOverride, userOrId = null) {
  const storage = getSafeStorage(storageOverride);
  if (!storage) return;
  try {
    storage.setItem(getReadinessStorageKey(userOrId), JSON.stringify(nextState));
  } catch {
    // Ignore quota or restricted storage errors cleanly
  }
}

function emitReadinessUpdated() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(READINESS_UPDATED_EVENT));
}

/**
 * Compute live 4-part actionable Safety Readiness Quests from user profile,
 * paired hardware state, and today's safety check-in status.
 */
export function evaluateSafetyQuests({
  user,
  devices = [],
  selectedDevice = null,
  checkedInToday = false,
} = {}) {
  const hasEmergencyContact = Boolean(
    user?.emergencyContactName && user?.emergencyContactPhone,
  );
  const hasBiometrics = Boolean(
    user?.phoneNumber &&
      user?.height != null &&
      user?.height !== "" &&
      user?.weight != null &&
      user?.weight !== "",
  );
  const hasWearable = Boolean(
    selectedDevice || devices.some((device) => device?.status === "active"),
  );

  const quests = [
    {
      id: "emergency_contact",
      label: "Emergency Contact Set",
      detail: hasEmergencyContact
        ? `${user.emergencyContactName} configured for SOS alerts`
        : "Add an emergency contact so fall & SOS alerts route immediately",
      completed: hasEmergencyContact,
      actionLabel: hasEmergencyContact ? "Review" : "Add Contact",
      actionRoute: "/settings?tab=account",
    },
    {
      id: "operator_biometrics",
      label: "Operator Biometrics & Phone",
      detail: hasBiometrics
        ? "Height, weight, and operator phone verified"
        : "Complete phone, height & weight for accurate fall risk calibration",
      completed: hasBiometrics,
      actionLabel: hasBiometrics ? "Review" : "Complete",
      actionRoute: "/settings?tab=account",
    },
    {
      id: "wearable_linked",
      label: "Wearable Paired & Active",
      detail: hasWearable
        ? `${selectedDevice?.deviceName || selectedDevice?.name || "Active wearable"} connected`
        : "Pair your ESP32-S3 wearable to arm live vitals and GPS",
      completed: hasWearable,
      actionLabel: hasWearable ? "Manage" : "Pair Device",
      actionRoute: "/settings?tab=wearables",
    },
    {
      id: "safety_checkin",
      label: "Pre-Trail Safety Check-In",
      detail: checkedInToday
        ? "Verified ready for today's trail watch"
        : "Confirm your contact & gear are ready to extend your streak",
      completed: Boolean(checkedInToday),
      actionLabel: checkedInToday ? "Verified" : "Check In",
      actionType: "checkin",
    },
  ];

  // Score Trail Readiness strictly from the 3 permanent backend setup checks
  // so daily localStorage check-ins never cause false "incomplete" amber scores.
  const setupQuests = quests.filter((quest) => quest.id !== "safety_checkin");
  const completedCount = setupQuests.filter((quest) => quest.completed).length;
  const totalCount = setupQuests.length;
  const readinessScore = Math.round((completedCount / totalCount) * 100);

  return {
    quests,
    completedCount,
    totalCount,
    readinessScore,
    isTrailReady: completedCount === totalCount,
  };
}

/**
 * Evaluate check-in streak, unlocked milestones, and tiered returning-operator status.
 * Returning tiers:
 * - "active": < 7 days since last activity
 * - "returning_recheck": 7..29 days away -> compact Dashboard pre-trail re-check
 * - "returning_inactive": 30+ days away -> full returning safety re-check
 */
export function evaluateSafetyReadiness({
  user,
  devices = [],
  selectedDevice = null,
  lastSeen = null,
  now = Date.now(),
  storage,
} = {}) {
  const userId = resolveUserId(user);
  const state = readReadinessState(storage, userId);
  const tourState = readTourState(storage, userId);
  const todayKey = toLocalDateKey(now);

  const lastCheckInDate = state?.lastCheckInDate || null;
  const checkedInToday = lastCheckInDate === todayKey;
  const rawStreak = Number(state?.streakDays || 0);
  const daysSinceCheckIn = lastCheckInDate ? diffCalendarDays(lastCheckInDate, todayKey) : null;

  let currentStreak = 0;
  let brokenFromStreak = 0;
  if (rawStreak > 0) {
    if (daysSinceCheckIn === 0 || daysSinceCheckIn === 1) {
      currentStreak = rawStreak;
    } else if (daysSinceCheckIn != null && daysSinceCheckIn > 1) {
      brokenFromStreak = rawStreak;
    }
  }

  const bestStreak = Math.max(Number(state?.bestStreak || 0), currentStreak);
  const totalCheckIns = Number(state?.totalCheckIns || 0);

  // Anchor absence calculation to a stable timestamp prior to today's active session
  const storedAnchor =
    state?.anchorDate === todayKey && state?.previousActiveAt
      ? Number(state.previousActiveAt)
      : Number(state?.lastActiveAt || tourState?.lastSeenAt || tourState?.completedAt || tourState?.dismissedAt || 0);

  const daysAway =
    storedAnchor > 0 && now > storedAnchor ? Math.floor((now - storedAnchor) / DAY_MS) : 0;

  let returningTier = "active";
  if (daysAway >= INACTIVITY_RETRIGGER_DAYS) {
    returningTier = "returning_inactive";
  } else if (daysAway >= QUICK_RECHECK_DAYS) {
    returningTier = "returning_recheck";
  }

  const recheckConfirmedToday = state?.recheckConfirmedDate === todayKey;
  const needsRecheck = returningTier !== "active" && !recheckConfirmedToday;

  const syncTime = lastSeen || selectedDevice?.lastSeen || null;
  const syncAgeHours = syncTime
    ? Math.max(0, Math.round((now - new Date(syncTime).getTime()) / (60 * 60 * 1000)))
    : null;

  const questSummary = evaluateSafetyQuests({
    user,
    devices,
    selectedDevice,
    checkedInToday,
  });

  const milestones = SAFETY_MILESTONES.map((milestone) => {
    let unlocked = false;
    if (milestone.thresholdType === "totalCheckIns") {
      unlocked = totalCheckIns >= milestone.threshold;
    } else if (milestone.thresholdType === "readiness") {
      unlocked = questSummary.readinessScore >= milestone.threshold;
    } else if (milestone.thresholdType === "bestStreak") {
      unlocked = bestStreak >= milestone.threshold;
    }
    return { ...milestone, unlocked };
  });

  return {
    ...questSummary,
    todayKey,
    checkedInToday,
    currentStreak,
    bestStreak,
    brokenFromStreak,
    totalCheckIns,
    daysAway,
    returningTier,
    needsRecheck,
    recheckConfirmedToday,
    syncAgeHours,
    milestones,
  };
}

/**
 * Record today's dashboard presence cleanly without erasing a multi-day returning anchor
 * during the same calendar day before the operator acknowledges their re-check.
 */
export function recordSessionPresence({ user, now = Date.now(), storage } = {}) {
  const userId = resolveUserId(user);
  if (!userId) return null;

  const todayKey = toLocalDateKey(now);
  const prev = readReadinessState(storage, userId) || {};
  const tourState = readTourState(storage, userId);

  const priorTimestamp = Number(
    prev.lastActiveAt || tourState?.lastSeenAt || tourState?.completedAt || tourState?.dismissedAt || 0,
  );

  // Preserve the pre-return timestamp for today so the re-check card stays consistent across re-renders
  const previousActiveAt =
    prev.anchorDate === todayKey ? prev.previousActiveAt ?? priorTimestamp : priorTimestamp;

  const next = {
    ...prev,
    userId,
    anchorDate: todayKey,
    previousActiveAt: previousActiveAt || now,
    lastActiveAt: now,
  };

  writeReadinessState(next, storage, userId);
  return next;
}

/**
 * Verify today's Pre-Trail Safety Check-In, increment streak if consecutive,
 * unlock check-in milestones, and clear any pending returning-operator re-check.
 */
export function recordSafetyCheckIn({ user, now = Date.now(), storage } = {}) {
  const userId = resolveUserId(user);
  const todayKey = toLocalDateKey(now);
  const prev = readReadinessState(storage, userId) || {};

  const lastDate = prev.lastCheckInDate || null;
  const gap = lastDate ? diffCalendarDays(lastDate, todayKey) : null;

  let nextStreak = Number(prev.streakDays || 0);
  let nextTotal = Number(prev.totalCheckIns || 0);

  if (lastDate !== todayKey) {
    nextStreak = gap === 1 ? Math.max(1, nextStreak + 1) : 1;
    nextTotal += 1;
  } else if (nextStreak < 1) {
    nextStreak = 1;
  }

  const nextBest = Math.max(Number(prev.bestStreak || 0), nextStreak);
  const next = {
    ...prev,
    userId,
    streakDays: nextStreak,
    bestStreak: nextBest,
    totalCheckIns: nextTotal,
    lastCheckInDate: todayKey,
    lastCheckInAt: now,
    recheckConfirmedDate: todayKey,
    anchorDate: todayKey,
    previousActiveAt: now,
    lastActiveAt: now,
  };

  writeReadinessState(next, storage, userId);
  emitReadinessUpdated();
  return next;
}

/**
 * Acknowledge a returning-operator re-check without forcibly incrementing check-in if dismissed.
 */
export function dismissReturningRecheck({ user, now = Date.now(), storage } = {}) {
  const userId = resolveUserId(user);
  const todayKey = toLocalDateKey(now);
  const prev = readReadinessState(storage, userId) || {};
  const next = {
    ...prev,
    userId,
    recheckConfirmedDate: todayKey,
    anchorDate: todayKey,
    previousActiveAt: now,
    lastActiveAt: now,
  };
  writeReadinessState(next, storage, userId);
  emitReadinessUpdated();
  return prev;
}

/**
 * Restore a previously dismissed returning-operator re-check state (Undo action).
 */
export function restoreReturningRecheck({ user, previousState, storage } = {}) {
  const userId = resolveUserId(user);
  if (!previousState || typeof previousState !== "object") return null;
  writeReadinessState({ ...previousState, userId }, storage, userId);
  emitReadinessUpdated();
  return previousState;
}
