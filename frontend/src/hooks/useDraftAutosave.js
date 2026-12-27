import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_PREFIX = "trailguard:draft:";
const DEFAULT_EXCLUDE_KEYS = ["password", "currentPassword", "newPassword", "token", "code"];

function getDefaultStorage() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function sanitizeDraftValue(value, excludeKeys = DEFAULT_EXCLUDE_KEYS) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  const blocked = new Set(excludeKeys);
  const clean = {};
  for (const [k, v] of Object.entries(value)) {
    if (!blocked.has(k)) {
      clean[k] = v;
    }
  }
  return clean;
}

export function readDraft(key, { storage = getDefaultStorage() } = {}) {
  if (!key || !storage) return null;
  try {
    const raw = storage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !("value" in parsed)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeDraft(
  key,
  value,
  { storage = getDefaultStorage(), excludeKeys = DEFAULT_EXCLUDE_KEYS, now = Date.now() } = {},
) {
  if (!key || !storage) return null;
  try {
    const record = {
      value: sanitizeDraftValue(value, excludeKeys),
      savedAt: now,
    };
    storage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(record));
    return record;
  } catch {
    return null;
  }
}

export function removeDraft(key, { storage = getDefaultStorage() } = {}) {
  if (!key || !storage) return;
  try {
    storage.removeItem(`${STORAGE_PREFIX}${key}`);
  } catch {
    // Ignore storage removal errors in restricted browsing modes.
  }
}

/**
 * Debounced form draft autosave and restore hook.
 * Automatically strips sensitive keys (password, token, OTP code) before persisting.
 */
export function useDraftAutosave({
  key,
  value,
  enabled = true,
  delayMs = 400,
  excludeKeys = DEFAULT_EXCLUDE_KEYS,
  storage = getDefaultStorage(),
  onRestore = null,
}) {
  const [hasRestoredDraft, setHasRestoredDraft] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const didRestoreRef = useRef(false);

  useEffect(() => {
    if (!enabled || !key || didRestoreRef.current) return;
    didRestoreRef.current = true;
    const saved = readDraft(key, { storage });
    if (saved && saved.value !== undefined) {
      setHasRestoredDraft(true);
      setLastSavedAt(saved.savedAt || null);
      if (typeof onRestore === "function") {
        onRestore(saved.value, saved.savedAt || null);
      }
    }
  }, [enabled, key, storage, onRestore]);

  useEffect(() => {
    if (!enabled || !key) return undefined;
    const timer = setTimeout(() => {
      const saved = writeDraft(key, value, { storage, excludeKeys });
      if (saved) {
        setLastSavedAt(saved.savedAt);
      }
    }, Math.max(0, delayMs));
    return () => clearTimeout(timer);
  }, [enabled, key, value, delayMs, excludeKeys, storage]);

  const clearDraft = useCallback(() => {
    removeDraft(key, { storage });
    setHasRestoredDraft(false);
    setLastSavedAt(null);
  }, [key, storage]);

  const restoreDraft = useCallback(() => {
    const saved = readDraft(key, { storage });
    if (saved && saved.value !== undefined) {
      setHasRestoredDraft(true);
      setLastSavedAt(saved.savedAt || null);
      return saved.value;
    }
    return null;
  }, [key, storage]);

  return {
    hasRestoredDraft,
    lastSavedAt,
    clearDraft,
    restoreDraft,
  };
}

export default useDraftAutosave;
