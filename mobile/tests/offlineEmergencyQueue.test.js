import test from "node:test";
import assert from "node:assert/strict";
import {
  enqueueOfflineEmergencyAction,
  flushOfflineEmergencyQueue,
  getOfflineEmergencyQueue,
} from "../src/lib/offlineEmergencyQueue.js";

function createMemoryStorage() {
  const store = new Map();
  return {
    async getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    async setItem(key, value) {
      store.set(key, value);
    },
  };
}

test("persists offline emergency actions and flushes FIFO on connectivity return", async () => {
  const storage = createMemoryStorage();
  const baseNow = 1_700_000_000_000;

  await enqueueOfflineEmergencyAction(
    { path: "/emergency/sessions", method: "POST", body: { triggerType: "manual_sos" } },
    { storage, nowMs: baseNow },
  );
  await enqueueOfflineEmergencyAction(
    { path: "/emergency/sessions/s1/location", method: "POST", body: { latitude: 30.1, longitude: 78.2 } },
    { storage, nowMs: baseNow + 5000 },
  );

  const pendingBefore = await getOfflineEmergencyQueue({ storage, nowMs: baseNow + 6000 });
  assert.equal(pendingBefore.length, 2);

  const dispatched = [];
  const result = await flushOfflineEmergencyQueue(
    async (action) => {
      dispatched.push(action.path);
    },
    { storage, nowMs: baseNow + 6000 },
  );

  assert.deepEqual(result, { flushed: 2, remaining: 0 });
  assert.deepEqual(dispatched, [
    "/emergency/sessions",
    "/emergency/sessions/s1/location",
  ]);
  const pendingAfter = await getOfflineEmergencyQueue({ storage, nowMs: baseNow + 7000 });
  assert.equal(pendingAfter.length, 0);
});

test("stops flushing on network outage and preserves remaining items safely", async () => {
  const storage = createMemoryStorage();
  const baseNow = 1_700_000_000_000;

  await enqueueOfflineEmergencyAction(
    { path: "/emergency/sessions", method: "POST", body: { triggerType: "fall" } },
    { storage, nowMs: baseNow },
  );
  await enqueueOfflineEmergencyAction(
    { path: "/emergency/sessions/s2/location", method: "POST", body: { latitude: 31.1, longitude: 79.2 } },
    { storage, nowMs: baseNow + 1000 },
  );

  let count = 0;
  const result = await flushOfflineEmergencyQueue(
    async () => {
      count += 1;
      if (count === 2) {
        const err = new Error("Offline");
        err.retryable = true;
        throw err;
      }
    },
    { storage, nowMs: baseNow + 2000 },
  );

  assert.deepEqual(result, { flushed: 1, remaining: 1 });
  const remaining = await getOfflineEmergencyQueue({ storage, nowMs: baseNow + 2000 });
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].path, "/emergency/sessions/s2/location");
});
