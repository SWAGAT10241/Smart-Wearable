const assert = require("node:assert/strict");
const test = require("node:test");
const {
  TelemetryProtocolError,
  TelemetrySequenceTracker,
  parseTelemetryFrame,
} = require("../src/lib/ble/telemetryProtocol");

const deviceId = "b3fdc7e3-995b-4f32-9d37-c8aaf9bb9f2a";
const bootId = "6e8f6f5d-747a-4a01-8c5e-2be9b8a3d5ae";
const nowMs = Date.parse("2026-10-08T06:20:00.000Z");

function makeFrame(overrides = {}) {
  return {
    schemaVersion: 1,
    messageType: "telemetry",
    deviceId,
    bootId,
    sequence: 10,
    timestamp: new Date(nowMs).toISOString(),
    payload: {
      heartRateBpm: 78,
      spo2Percent: 98,
      temperatureC: 36.7,
      batteryPercent: 72,
      charging: false,
      sensorHealth: {
        heartRate: "ok",
        spo2: "ok",
        temperature: "ok",
      },
      riskEngineStatus: "normal",
    },
    ...overrides,
  };
}

function parse(frame) {
  return parseTelemetryFrame(JSON.stringify(frame), { nowMs });
}

function assertProtocolError(input, code) {
  assert.throws(
    () => parseTelemetryFrame(input, { nowMs }),
    (error) =>
      error instanceof TelemetryProtocolError && error.code === code,
  );
}

test("parses a valid UTF-8 telemetry envelope and retains readings", () => {
  const frame = makeFrame();
  const bytes = Array.from(new TextEncoder().encode(JSON.stringify(frame)));

  assert.deepEqual(parseTelemetryFrame(bytes, { nowMs }), frame);
});

test("normalizes uppercase wearable and boot IDs", () => {
  const frame = makeFrame({
    deviceId: deviceId.toUpperCase(),
    bootId: bootId.toUpperCase(),
  });

  assert.equal(parse(frame).deviceId, deviceId);
  assert.equal(parse(frame).bootId, bootId);
});

test("rejects oversized, malformed, and invalid UTF-8 packets", () => {
  assertProtocolError(" ".repeat(513), "frame_too_large");
  assertProtocolError("{", "malformed_json");
  assertProtocolError([0xc3], "invalid_utf8");
});

test("rejects mismatched identities and invalid sensor readings", () => {
  assertProtocolError(
    JSON.stringify({ ...makeFrame(), deviceId: "not-a-uuid" }),
    "invalid_identity",
  );
  assertProtocolError(
    JSON.stringify({
      ...makeFrame(),
      payload: { ...makeFrame().payload, spo2Percent: 101 },
    }),
    "invalid_reading",
  );
});

test("reorders bounded gaps and rejects duplicate or distant packets", () => {
  const tracker = new TelemetrySequenceTracker();
  const first = parse(makeFrame({ sequence: 40 }));
  const third = parse(makeFrame({ sequence: 42 }));
  const second = parse(makeFrame({ sequence: 41 }));

  assert.equal(tracker.push(first, 0).status, "delivered");
  assert.equal(tracker.push(third, 1).status, "buffered");
  assert.equal(tracker.push(third, 2).status, "duplicate");
  assert.deepEqual(tracker.push(second, 3).delivered, [second, third]);
  assert.equal(
    tracker.push(parse(makeFrame({ sequence: 80 })), 4).status,
    "gap_too_large",
  );
});
