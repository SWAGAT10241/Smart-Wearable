const assert = require("node:assert/strict");
const test = require("node:test");
const {
  MAX_RECONNECT_ATTEMPTS,
  getReconnectDelay,
  getSignalQuality,
} = require("../src/lib/ble/reconnectPolicy");

test("uses jittered exponential backoff capped at thirty seconds", () => {
  assert.equal(getReconnectDelay(0, () => 0.5), 1000);
  assert.equal(getReconnectDelay(1, () => 0.5), 2000);
  assert.equal(getReconnectDelay(5, () => 0.5), 30000);
  assert.equal(getReconnectDelay(9, () => 0.5), 30000);
  assert.equal(getReconnectDelay(MAX_RECONNECT_ATTEMPTS), null);
});

test("rejects invalid retry inputs and classifies RSSI quality", () => {
  assert.throws(() => getReconnectDelay(-1), RangeError);
  assert.throws(() => getReconnectDelay(0, () => 1.1), RangeError);
  assert.equal(getSignalQuality(-58), "excellent");
  assert.equal(getSignalQuality(-67), "good");
  assert.equal(getSignalQuality(-76), "fair");
  assert.equal(getSignalQuality(-90), "weak");
  assert.equal(getSignalQuality(null), "unavailable");
});
