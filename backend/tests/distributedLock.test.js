process.env.NODE_ENV = "test";

const {
  createMemoryLockStore,
  createRedisLockStore,
  createDistributedLockManager,
} = require("../utils/distributedLock");

describe("distributedLock (Redis NX/PX + memory fallback)", () => {
  test("prevents concurrent double-execution, honors TTL expiry, and guards against foreign unlock", async () => {
    let now = 10_000;
    let seq = 0;
    const store = createMemoryLockStore({ nowFn: () => now });
    const manager = createDistributedLockManager({
      store,
      defaultTtlMs: 2000,
      tokenFactory: () => `tok-${++seq}`,
    });

    const lockA = await manager.acquire("dispatch:session-1");
    expect(lockA).not.toBeNull();
    expect(await manager.acquire("dispatch:session-1")).toBeNull();

    await expect(
      manager.withLock("dispatch:session-1", async () => "never"),
    ).rejects.toMatchObject({ code: "LOCK_CONTENTION" });

    // Simulate TTL expiry: worker B acquires lock cleanly
    now += 2500;
    const lockB = await manager.acquire("dispatch:session-1");
    expect(lockB).not.toBeNull();

    // Stale worker A releasing cannot delete worker B's active lock
    expect(await lockA.release()).toBe(false);
    expect(await manager.acquire("dispatch:session-1")).toBeNull();

    // Worker B releases cleanly and withLock executes and cleans up even on error
    expect(await lockB.release()).toBe(true);
    await expect(
      manager.withLock("dispatch:session-1", async () => {
        throw new Error("job failed");
      }),
    ).rejects.toThrow("job failed");

    const afterErr = await manager.acquire("dispatch:session-1");
    expect(afterErr).not.toBeNull();
    await afterErr.release();
  });

  test("createRedisLockStore uses atomic SET NX PX and Lua token-checked unlock", async () => {
    const kv = new Map();
    const fakeRedis = {
      async set(key, value, opts) {
        expect(opts).toEqual({ NX: true, PX: 5000 });
        if (kv.has(key)) return null;
        kv.set(key, value);
        return "OK";
      },
      async eval(_script, { keys, arguments: args }) {
        if (kv.get(keys[0]) === args[0]) {
          kv.delete(keys[0]);
          return 1;
        }
        return 0;
      },
    };

    const store = createRedisLockStore(fakeRedis, { prefix: "swaas:lock:" });
    expect(await store.acquire("job:alpha", "owner-1", 5000)).toBe(true);
    expect(await store.acquire("job:alpha", "owner-2", 5000)).toBe(false);
    expect(await store.release("job:alpha", "owner-2")).toBe(false);
    expect(await store.release("job:alpha", "owner-1")).toBe(true);
  });
});
