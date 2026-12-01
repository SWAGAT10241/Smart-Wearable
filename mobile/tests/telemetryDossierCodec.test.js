const test = require("node:test");
const assert = require("node:assert/strict");

const {
  LOCAL_RETENTION_DAYS,
  LOCAL_RETENTION_MS,
  EMERGENCY_RETENTION_MS,
  MAX_EMERGENCY_SAMPLES,
  MAX_LOCAL_HISTORY_SAMPLES,
  decodeTelemetrySample,
  splitTelemetrySeries,
  mergeLocalAndCloudSeries,
} = require("../src/lib/telemetrySampleCodec");

test("retention constants enforce 7-day local and 6-hour emergency bounds", () => {
  assert.equal(LOCAL_RETENTION_DAYS, 7);
  assert.equal(LOCAL_RETENTION_MS, 7 * 24 * 60 * 60 * 1000);
  assert.equal(EMERGENCY_RETENTION_MS, 6 * 60 * 60 * 1000);
  assert.equal(MAX_EMERGENCY_SAMPLES, 360);
  assert.equal(MAX_LOCAL_HISTORY_SAMPLES, 7 * 24 * 60);
});

test("decodeTelemetrySample parses valid minute array and preserves null optional metrics", () => {
  const ts = Date.UTC(2026, 11, 1, 12, 0, 0);
  const decoded = decodeTelemetrySample([
    ts,
    1.02,
    2.45,
    14,
    78,
    98,
    null,
    87,
    27.175,
    88.613,
    1900,
    62,
  ]);

  assert.deepEqual(decoded, {
    timestampMs: ts,
    timestamp: new Date(ts).toISOString(),
    avgAccelG: 1.02,
    maxAccelG: 2.45,
    postureAngle: 14,
    heartRate: 78,
    spo2: 98,
    temperature: null,
    batteryLevel: 87,
    latitude: 27.175,
    longitude: 88.613,
    altitude: 1900,
    humidity: 62,
  });
});

test("decodeTelemetrySample rejects invalid or empty samples", () => {
  assert.equal(decodeTelemetrySample(null), null);
  assert.equal(decodeTelemetrySample([]), null);
  assert.equal(decodeTelemetrySample([0, 1, 1]), null);
  assert.equal(decodeTelemetrySample(["bad-ts", 1, 1]), null);
});

test("splitTelemetrySeries filters strictly within [sinceMs, untilMs] and splits channels", () => {
  const t0 = Date.UTC(2026, 11, 1, 10, 0, 0);
  const t1 = t0 + 60_000;
  const t2 = t0 + 120_000;
  const t3 = t0 + 180_000;

  const samples = [
    [t0, 1, 1, 0, 70, 97, 21.5, 90, 27.1, 88.6, 1500, 50],
    [t1, 1, 1, 0, 74, 98, null, 89, 27.11, 88.61, 1510, null],
    [t2, 1, 1, 0, null, null, 20.1, 88, null, null, null, 68],
    [t3, 1, 1, 0, 82, 99, 19.8, 87, 27.12, 88.62, 1520, 70],
  ];

  const result = splitTelemetrySeries(samples, t1, t2);
  assert.equal(result.sampleCount, 2);
  assert.equal(result.vitals.length, 1);
  assert.deepEqual(result.vitals[0], {
    id: `local-v-${t1}`,
    source: "local",
    heartRate: 74,
    spo2: 98,
    batteryLevel: 89,
    timestamp: new Date(t1).toISOString(),
  });
  assert.equal(result.environment.length, 1);
  assert.deepEqual(result.environment[0], {
    id: `local-e-${t2}`,
    source: "local",
    temperature: 20.1,
    humidity: 68,
    timestamp: new Date(t2).toISOString(),
  });
  assert.equal(result.locations.length, 1);
  assert.deepEqual(result.locations[0], {
    id: `local-l-${t1}`,
    source: "local",
    latitude: 27.11,
    longitude: 88.61,
    altitude: 1510,
    timestamp: new Date(t1).toISOString(),
  });
});

test("mergeLocalAndCloudSeries preserves cloud list verbatim when local is empty", () => {
  const cloud = [{ label: "new" }];
  assert.deepEqual(mergeLocalAndCloudSeries([], cloud), cloud);
});

test("mergeLocalAndCloudSeries deduplicates matching timestamps preferring local and sorts chronologically", () => {
  const ts1 = "2026-12-01T10:00:00.000Z";
  const ts2 = "2026-12-01T10:01:00.000Z";
  const ts3 = "2026-12-01T10:02:00.000Z";

  const local = [
    { id: "local-3", source: "local", heartRate: 80, timestamp: ts3 },
    { id: "local-1", source: "local", heartRate: 72, timestamp: ts1 },
  ];
  const cloud = [
    { id: "cloud-1", source: "cloud", heartRate: 70, timestamp: ts1 },
    { id: "cloud-2", source: "cloud", heartRate: 75, timestamp: ts2 },
  ];

  const merged = mergeLocalAndCloudSeries(local, cloud);
  assert.deepEqual(
    merged.map((entry) => entry.id),
    ["local-1", "cloud-2", "local-3"],
  );
});

test("mergeLocalAndCloudSeries ignores invalid timestamps without throwing", () => {
  const tsValid = "2026-12-01T10:00:00.000Z";
  const local = [
    { id: "local-invalid", source: "local", timestamp: "not-a-date" },
    { id: "local-valid", source: "local", timestamp: tsValid },
  ];
  const cloud = [
    { id: "cloud-invalid", source: "cloud", timestamp: "bad-iso" },
    { id: "cloud-null", source: "cloud", timestamp: null },
    { id: "cloud-dup", source: "cloud", timestamp: tsValid },
  ];

  const merged = mergeLocalAndCloudSeries(local, cloud);
  assert.deepEqual(
    merged.map((entry) => entry.id),
    ["local-invalid", "cloud-invalid", "cloud-null", "local-valid"],
  );
});
