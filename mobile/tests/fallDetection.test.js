const test = require("node:test");
const assert = require("node:assert/strict");
const { FallDetectionEngine } = require("../src/lib/fallDetection");

const upright = { x: 0, y: 0, z: 1 };
const tilted60 = { x: Math.sin(Math.PI / 3), y: 0, z: Math.cos(Math.PI / 3) };

function startFall(engine) {
  engine.addSample(upright, 0);
  engine.addSample({ x: 0, y: 0, z: 0.2 }, 100);
  engine.addSample({ x: 0, y: 0, z: 0.2 }, 200);
  engine.addSample({ x: 0, y: 0, z: 3.2 }, 300);
}

test("confirms a fall after freefall, impact, a 60-degree change, and three seconds of repose", () => {
  const engine = new FallDetectionEngine();
  startFall(engine);

  assert.equal(engine.addSample(tilted60, 600), null);
  assert.equal(engine.addSample(tilted60, 3599), null);
  assert.deepEqual(engine.addSample(tilted60, 3600), {
    detectedAt: 3600,
    impactMagnitude: 3.2,
    postureAngle: 60,
  });
});

test("requires impact strictly above 3g and after a sufficiently long freefall", () => {
  const exactThreshold = new FallDetectionEngine();
  exactThreshold.addSample(upright, 0);
  exactThreshold.addSample({ x: 0, y: 0, z: 0.2 }, 100);
  exactThreshold.addSample({ x: 0, y: 0, z: 0.2 }, 200);
  exactThreshold.addSample({ x: 0, y: 0, z: 3 }, 300);
  assert.equal(exactThreshold.getSnapshot().phase, "monitoring");
  exactThreshold.addSample({ x: 0, y: 0, z: 3.2 }, 400);
  assert.equal(exactThreshold.getSnapshot().phase, "monitoring");

  const briefFreefall = new FallDetectionEngine();
  briefFreefall.addSample(upright, 0);
  briefFreefall.addSample({ x: 0, y: 0, z: 0.2 }, 100);
  briefFreefall.addSample({ x: 0, y: 0, z: 3.2 }, 150);
  assert.equal(briefFreefall.getSnapshot().phase, "monitoring");
});

test("dismissal resets a candidate so a false alarm cannot escalate later", () => {
  const engine = new FallDetectionEngine();
  startFall(engine);
  engine.dismiss();

  assert.equal(engine.addSample(tilted60, 600), null);
  assert.equal(engine.getSnapshot().phase, "monitoring");
});

test("does not detect an impact without a preceding freefall", () => {
  const engine = new FallDetectionEngine();
  engine.addSample(upright, 0);
  engine.addSample({ x: 0, y: 0, z: 3.5 }, 100);
  assert.equal(engine.getSnapshot().phase, "monitoring");
});
