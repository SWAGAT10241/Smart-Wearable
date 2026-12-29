const DEFAULT_MAX_VERSIONS = 15;
const STORAGE_PREFIX = "swaas:version-history:";

function getStorage(customStorage) {
  if (customStorage) return customStorage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function listVersions(scopeKey, { storage } = {}) {
  const store = getStorage(storage);
  if (!scopeKey || !store) return [];
  try {
    const raw = store.getItem(`${STORAGE_PREFIX}${scopeKey}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordVersionSnapshot(
  scopeKey,
  snapshot,
  { label = "Saved update", storage, maxVersions = DEFAULT_MAX_VERSIONS, now = Date.now() } = {},
) {
  const store = getStorage(storage);
  if (!scopeKey || !snapshot || typeof snapshot !== "object" || !store) {
    return [];
  }

  const current = listVersions(scopeKey, { storage: store });
  const entry = {
    versionId: `v_${now}_${current.length + 1}`,
    savedAt: new Date(now).toISOString(),
    label: String(label || "Saved update"),
    snapshot: { ...snapshot },
  };

  const next = [entry, ...current].slice(0, Math.max(1, maxVersions));
  try {
    store.setItem(`${STORAGE_PREFIX}${scopeKey}`, JSON.stringify(next));
  } catch {
    // Ignore quota errors in restricted storage modes
  }
  return next;
}

export function clearVersions(scopeKey, { storage } = {}) {
  const store = getStorage(storage);
  if (!scopeKey || !store) return;
  try {
    store.removeItem(`${STORAGE_PREFIX}${scopeKey}`);
  } catch {
    // Ignore storage errors
  }
}
