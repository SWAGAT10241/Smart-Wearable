const OFFLINE_QUEUE_KEY = "trailguard_offline_emergency_queue_v1";
const MAX_QUEUED_ITEMS = 50;
const MAX_ITEM_AGE_MS = 24 * 60 * 60 * 1000;

async function resolveDefaultStorage() {
  const SecureStore = await import("expo-secure-store");
  return {
    getItem: (key) => SecureStore.getItemAsync(key),
    setItem: (key, value) => SecureStore.setItemAsync(key, value),
  };
}

function pruneQueue(entries, nowMs = Date.now()) {
  if (!Array.isArray(entries)) return [];
  const cutoff = nowMs - MAX_ITEM_AGE_MS;
  return entries
    .filter((entry) => {
      if (!entry || typeof entry !== "object" || typeof entry.path !== "string") {
        return false;
      }
      const createdMs = Number(entry.createdAtMs || 0);
      return Number.isFinite(createdMs) && createdMs >= cutoff;
    })
    .slice(-MAX_QUEUED_ITEMS);
}

export async function getOfflineEmergencyQueue({
  storage,
  nowMs = Date.now(),
} = {}) {
  const store = storage || (await resolveDefaultStorage());
  try {
    const raw = await store.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return pruneQueue(parsed, nowMs);
  } catch {
    return [];
  }
}

export async function enqueueOfflineEmergencyAction(
  action,
  { storage, nowMs = Date.now() } = {},
) {
  const store = storage || (await resolveDefaultStorage());
  const current = await getOfflineEmergencyQueue({ storage: store, nowMs });

  const nextEntry = {
    id:
      action?.id ||
      `off_${nowMs}_${Math.random().toString(36).slice(2, 8)}`,
    path: String(action?.path || "/emergency/sessions"),
    method: String(action?.method || "POST").toUpperCase(),
    body: action?.body ?? {},
    createdAtMs: nowMs,
  };

  const updated = pruneQueue([...current, nextEntry], nowMs);
  await store.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(updated));
  return nextEntry;
}

export async function flushOfflineEmergencyQueue(
  dispatcher,
  { storage, nowMs = Date.now() } = {},
) {
  if (typeof dispatcher !== "function") {
    throw new Error("A dispatcher callback is required to flush offline actions");
  }

  const store = storage || (await resolveDefaultStorage());
  const queue = await getOfflineEmergencyQueue({ storage: store, nowMs });
  if (queue.length === 0) {
    return { flushed: 0, remaining: 0 };
  }

  const remaining = [];
  let flushed = 0;

  for (let i = 0; i < queue.length; i += 1) {
    const item = queue[i];
    try {
      await dispatcher(item);
      flushed += 1;
    } catch (error) {
      // Stop draining remaining items on network outage while preserving FIFO order
      if (error?.retryable !== false) {
        remaining.push(...queue.slice(i));
        break;
      }
    }
  }

  await store.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
  return { flushed, remaining: remaining.length };
}
