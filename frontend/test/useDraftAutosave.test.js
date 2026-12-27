import { describe, expect, it } from "vitest";
import {
  readDraft,
  removeDraft,
  sanitizeDraftValue,
  writeDraft,
} from "../src/hooks/useDraftAutosave";

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      map.set(k, String(v));
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe("useDraftAutosave storage helpers", () => {
  it("strips sensitive keys before persisting drafts", () => {
    const cleaned = sanitizeDraftValue({
      name: "Swagat",
      emergencyContact: "+91-12345",
      password: "secret",
      token: "jwt-123",
      code: "123456",
    });

    expect(cleaned).toEqual({
      name: "Swagat",
      emergencyContact: "+91-12345",
    });
  });

  it("writes, reads, and removes drafts under the namespaced key", () => {
    const storage = createMemoryStorage();
    const record = writeDraft(
      "profile-form",
      { fullName: "Swagat", password: "nope" },
      { storage, now: 1_700_000_000_000 },
    );

    expect(record).toEqual({
      value: { fullName: "Swagat" },
      savedAt: 1_700_000_000_000,
    });
    expect(readDraft("profile-form", { storage })).toEqual(record);

    removeDraft("profile-form", { storage });
    expect(readDraft("profile-form", { storage })).toBeNull();
  });

  it("fails closed to null on corrupted JSON or storage errors", () => {
    const storage = createMemoryStorage();
    storage.setItem("trailguard:draft:broken", "{not-json");
    expect(readDraft("broken", { storage })).toBeNull();

    const failingStorage = {
      getItem() {
        throw new Error("denied");
      },
      setItem() {
        throw new Error("quota");
      },
      removeItem() {
        throw new Error("denied");
      },
    };
    expect(readDraft("x", { storage: failingStorage })).toBeNull();
    expect(writeDraft("x", { a: 1 }, { storage: failingStorage })).toBeNull();
    expect(() => removeDraft("x", { storage: failingStorage })).not.toThrow();
  });
});
