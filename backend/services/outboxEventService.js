const crypto = require("crypto");

const ALLOWED_STATUSES = new Set(["pending", "published", "failed"]);
const PRIORITY_RANKS = Object.freeze({
  critical: 0,
  high: 1,
  normal: 2,
  low: 3,
});
const RETRY_BASE_MS = 1000;
const RETRY_MAX_MS = 30_000;

/**
 * Resolve a normalized job priority lane from explicit input or eventType.
 */
function resolveEventPriority(eventType = "", explicitPriority) {
  if (typeof explicitPriority === "string") {
    const normalized = explicitPriority.trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(PRIORITY_RANKS, normalized)) {
      return normalized;
    }
  }
  const type = String(eventType || "").toLowerCase();
  if (/sos|emergency|fall|panic/.test(type)) return "critical";
  if (/alert|risk|warning/.test(type)) return "high";
  if (/vitals|telemetry|analytics|archive/.test(type)) return "low";
  return "normal";
}

/**
 * Create a validated, idempotent Transactional Outbox event envelope
 * for safe asynchronous propagation across MongoDB, TimescaleDB, and Redis.
 *
 * @param {object} input
 * @returns {object}
 */
function createOutboxEvent({
  eventId,
  aggregateType,
  aggregateId,
  eventType,
  priority,
  payload = {},
  now = Date.now(),
} = {}) {
  if (!aggregateType || typeof aggregateType !== "string") {
    throw new Error("outbox aggregateType is required");
  }
  if (!aggregateId || typeof aggregateId !== "string") {
    throw new Error("outbox aggregateId is required");
  }
  if (!eventType || typeof eventType !== "string") {
    throw new Error("outbox eventType is required");
  }
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("outbox payload must be a plain object");
  }

  return {
    eventId: typeof eventId === "string" && eventId.trim() ? eventId.trim() : crypto.randomUUID(),
    aggregateType: aggregateType.trim(),
    aggregateId: aggregateId.trim(),
    eventType: eventType.trim(),
    priority: resolveEventPriority(eventType, priority),
    payload,
    status: "pending",
    retryCount: 0,
    lastError: null,
    availableAt: new Date(now).toISOString(),
    publishedAt: null,
    createdAt: new Date(now).toISOString(),
  };
}

/**
 * Compute capped exponential backoff for failed outbox deliveries.
 *
 * @param {number} retryCount
 * @returns {number}
 */
function computeRetryDelayMs(retryCount = 0) {
  const safeCount = Math.max(0, Number(retryCount) || 0);
  return Math.min(RETRY_MAX_MS, RETRY_BASE_MS * 2 ** safeCount);
}

/**
 * In-process idempotent outbox relay adapter.
 * Accepts any backing store implementing { listPending(now), markPublished(eventId, now), markRetry(eventId, error, nextAt) }
 * or defaults to an in-memory store for unit tests and local dry runs.
 */
class OutboxRelay {
  constructor({
    store = null,
    maxRetries = 5,
    maxQueueSize = 1000,
    maxConcurrent = 1,
    onDeadLetter = null,
  } = {}) {
    this.maxRetries = maxRetries;
    this.maxQueueSize = maxQueueSize;
    this.maxConcurrent = this.#normalizeConcurrency(maxConcurrent);
    this.onDeadLetter = typeof onDeadLetter === "function" ? onDeadLetter : null;
    this.publishedIds = new Set();
    this.deadLetters = [];
    this.store = store || this.#createMemoryStore();
  }

  #normalizeConcurrency(value) {
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
  }

  #createMemoryStore() {
    const records = new Map();
    return {
      enqueue(event) {
        if (!records.has(event.eventId)) {
          records.set(event.eventId, { ...event });
        }
        return records.get(event.eventId);
      },
      countPending() {
        let count = 0;
        for (const evt of records.values()) {
          if (evt.status === "pending") count += 1;
        }
        return count;
      },
      listPending(nowMs) {
        return Array.from(records.values()).filter(
          (evt) =>
            ALLOWED_STATUSES.has(evt.status) &&
            evt.status === "pending" &&
            new Date(evt.availableAt).getTime() <= nowMs,
        );
      },
      markPublished(eventId, nowMs) {
        const evt = records.get(eventId);
        if (!evt) return;
        evt.status = "published";
        evt.publishedAt = new Date(nowMs).toISOString();
        evt.lastError = null;
      },
      markRetry(eventId, errMessage, nextAvailableMs, failedPermanently) {
        const evt = records.get(eventId);
        if (!evt) return;
        evt.retryCount += 1;
        evt.lastError = String(errMessage || "delivery_failed").slice(0, 240);
        evt.availableAt = new Date(nextAvailableMs).toISOString();
        if (failedPermanently) {
          evt.status = "failed";
        }
      },
      getAll() {
        return Array.from(records.values());
      },
    };
  }

  enqueue(input) {
    if (
      typeof this.store.countPending === "function" &&
      this.store.countPending() >= this.maxQueueSize
    ) {
      const err = new Error(`Outbox backpressure: pending queue limit (${this.maxQueueSize}) reached`);
      err.code = "BACKPRESSURE_LIMIT";
      throw err;
    }
    const event = input?.eventId && input?.status === "pending" ? input : createOutboxEvent(input);
    return this.store.enqueue(event);
  }

  listDeadLetters() {
    return this.deadLetters.slice();
  }

  /**
   * Computes queue depth, retry pressure, and age of the oldest pending event
   * so worker lag alerts can trigger before SLA budgets degrade.
   */
  getLagMetrics(now = Date.now(), { lagThresholdMs = 30_000 } = {}) {
    const allRecords =
      typeof this.store.getAll === "function"
        ? this.store.getAll().filter((evt) => evt?.status === "pending")
        : [];
    const pendingList =
      allRecords.length > 0 ? allRecords : this.store.listPending(now) || [];

    let oldestCreatedMs = Infinity;
    let maxRetryCount = 0;
    let readyCount = 0;

    for (const evt of pendingList) {
      const createdMs = new Date(evt.createdAt || now).getTime();
      if (Number.isFinite(createdMs) && createdMs < oldestCreatedMs) {
        oldestCreatedMs = createdMs;
      }
      const retries = Number(evt.retryCount) || 0;
      if (retries > maxRetryCount) maxRetryCount = retries;
      const availableMs = new Date(evt.availableAt || 0).getTime();
      if (Number.isFinite(availableMs) && availableMs <= now) {
        readyCount += 1;
      }
    }

    const oldestPendingAgeMs =
      pendingList.length > 0 && Number.isFinite(oldestCreatedMs)
        ? Math.max(0, now - oldestCreatedMs)
        : 0;

    return {
      pendingCount: pendingList.length,
      readyCount,
      oldestPendingAgeMs,
      maxRetryCount,
      deadLetterCount: this.deadLetters.length,
      isLagging: oldestPendingAgeMs >= lagThresholdMs,
    };
  }

  async #deliverEvent(event, publishFn, now) {
    if (this.publishedIds.has(event.eventId)) {
      await this.store.markPublished(event.eventId, now);
      return "skipped";
    }

    try {
      await publishFn(event);
      this.publishedIds.add(event.eventId);
      await this.store.markPublished(event.eventId, now);
      return "published";
    } catch (err) {
      const nextRetryCount = (event.retryCount || 0) + 1;
      const failedPermanently = nextRetryCount >= this.maxRetries;
      const delayMs = computeRetryDelayMs(event.retryCount || 0);
      const errorMessage = err?.message || "publish_error";
      await this.store.markRetry(
        event.eventId,
        errorMessage,
        now + delayMs,
        failedPermanently,
      );
      if (failedPermanently) {
        const dlqEntry = {
          ...event,
          status: "failed",
          retryCount: nextRetryCount,
          lastError: String(errorMessage).slice(0, 240),
          deadLetteredAt: new Date(now).toISOString(),
        };
        this.deadLetters.push(dlqEntry);
        if (this.onDeadLetter) this.onDeadLetter(dlqEntry);
      }
      return "retried";
    }
  }

  async flush(publishFn, { now = Date.now(), maxConcurrent } = {}) {
    if (typeof publishFn !== "function") {
      throw new Error("publishFn must be a function");
    }

    const concurrencyLimit =
      maxConcurrent !== undefined
        ? this.#normalizeConcurrency(maxConcurrent)
        : this.maxConcurrent;

    const pendingRaw = await this.store.listPending(now);
    const pending = [...pendingRaw].sort((a, b) => {
      const rankA = PRIORITY_RANKS[resolveEventPriority(a.eventType, a.priority)] ?? PRIORITY_RANKS.normal;
      const rankB = PRIORITY_RANKS[resolveEventPriority(b.eventType, b.priority)] ?? PRIORITY_RANKS.normal;
      if (rankA !== rankB) return rankA - rankB;
      return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
    });

    const summary = { published: 0, retried: 0, skipped: 0 };
    if (pending.length === 0) {
      return summary;
    }

    let cursor = 0;
    const workerCount = Math.min(concurrencyLimit, pending.length);
    const runWorker = async () => {
      while (cursor < pending.length) {
        const index = cursor;
        cursor += 1;
        const outcome = await this.#deliverEvent(pending[index], publishFn, now);
        summary[outcome] += 1;
      }
    };

    await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
    return summary;
  }
}

/**
 * Isolates job queues into dedicated worker pools per priority lane
 * so slow low-priority analytics/telemetry jobs cannot starve urgent SOS events.
 */
class OutboxPoolManager {
  constructor({
    criticalConcurrency = 4,
    standardConcurrency = 2,
    lowConcurrency = 1,
    maxQueueSize = 1000,
    maxRetries = 5,
    onDeadLetter = null,
  } = {}) {
    this.pools = {
      critical: new OutboxRelay({
        maxConcurrent: criticalConcurrency,
        maxQueueSize,
        maxRetries,
        onDeadLetter,
      }),
      standard: new OutboxRelay({
        maxConcurrent: standardConcurrency,
        maxQueueSize,
        maxRetries,
        onDeadLetter,
      }),
      low: new OutboxRelay({
        maxConcurrent: lowConcurrency,
        maxQueueSize,
        maxRetries,
        onDeadLetter,
      }),
    };
  }

  #resolvePoolName(eventType, explicitPriority) {
    const priority = resolveEventPriority(eventType, explicitPriority);
    if (priority === "critical" || priority === "high") return "critical";
    if (priority === "low") return "low";
    return "standard";
  }

  enqueue(input) {
    const poolName = this.#resolvePoolName(input?.eventType, input?.priority);
    return {
      pool: poolName,
      event: this.pools[poolName].enqueue(input),
    };
  }

  async flushPool(poolName, publishFn, options = {}) {
    const target = this.pools[poolName];
    if (!target) {
      throw new Error(`Unknown outbox pool '${poolName}'`);
    }
    return target.flush(publishFn, options);
  }

  async flushAll(publishFn, options = {}) {
    const [critical, standard, low] = await Promise.all([
      this.pools.critical.flush(publishFn, options),
      this.pools.standard.flush(publishFn, options),
      this.pools.low.flush(publishFn, options),
    ]);
    return { critical, standard, low };
  }

  getMetrics(now = Date.now(), options = {}) {
    const critical = this.pools.critical.getLagMetrics(now, options);
    const standard = this.pools.standard.getLagMetrics(now, options);
    const low = this.pools.low.getLagMetrics(now, options);

    return {
      critical,
      standard,
      low,
      totalPending: critical.pendingCount + standard.pendingCount + low.pendingCount,
      maxPendingAgeMs: Math.max(
        critical.oldestPendingAgeMs,
        standard.oldestPendingAgeMs,
        low.oldestPendingAgeMs,
      ),
      totalDeadLetters:
        critical.deadLetterCount + standard.deadLetterCount + low.deadLetterCount,
      isLagging: critical.isLagging || standard.isLagging || low.isLagging,
    };
  }
}

module.exports = {
  createOutboxEvent,
  computeRetryDelayMs,
  resolveEventPriority,
  PRIORITY_RANKS,
  OutboxRelay,
  OutboxPoolManager,
  RETRY_BASE_MS,
  RETRY_MAX_MS,
};
