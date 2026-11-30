const FREEFALL_THRESHOLD_G = 0.5;
const IMPACT_THRESHOLD_G = 3;
const MIN_FREEFALL_MS = 80;
const MAX_IMPACT_DELAY_MS = 1500;
const MIN_POST_IMPACT_MS = 250;
const REPOSE_STILLNESS_MS = 3000;
const MAX_REPOSE_MS = 15000;
const MAX_STILLNESS_ANGLE_CHANGE = 12;

function magnitude({ x, y, z }) {
  return Math.sqrt(x * x + y * y + z * z);
}

function normalized(vector) {
  const length = magnitude(vector);
  if (!length) return null;
  return { x: vector.x / length, y: vector.y / length, z: vector.z / length };
}

function angleBetween(first, second) {
  if (!first || !second) return 0;
  const dot = first.x * second.x + first.y * second.y + first.z * second.z;
  const cosine = Math.max(-1, Math.min(1, dot));
  return (Math.acos(cosine) * 180) / Math.PI;
}

class FallDetectionEngine {
  constructor() {
    this.baseline = null;
    this.resetEvent();
  }

  resetEvent() {
    this.phase = "monitoring";
    this.freefallStartedAt = null;
    this.impactAt = null;
    this.impactMagnitude = null;
    this.stillnessStartedAt = null;
    this.stillnessVector = null;
    this.reposeVectorSum = { x: 0, y: 0, z: 0 };
    this.reposeSamples = 0;
    this.postureAngle = null;
  }

  dismiss() {
    this.resetEvent();
  }

  getSnapshot() {
    return { phase: this.phase, postureAngle: this.postureAngle };
  }

  addSample(sample, timestamp = Date.now()) {
    const vector = { x: sample.x, y: sample.y, z: sample.z };
    const g = magnitude(vector);

    if (!Number.isFinite(g) || !Number.isFinite(timestamp)) return null;

    if (this.phase === "monitoring") {
      if (g < FREEFALL_THRESHOLD_G) {
        this.phase = "freefall";
        this.freefallStartedAt = timestamp;
        return null;
      }

      this.updateBaseline(vector, g);
      return null;
    }

    if (this.phase === "freefall") {
      const freefallDuration = timestamp - this.freefallStartedAt;
      if (timestamp - this.freefallStartedAt > MAX_IMPACT_DELAY_MS) {
        this.resetEvent();
        this.updateBaseline(vector, g);
        return null;
      }

      if (g > IMPACT_THRESHOLD_G) {
        if (freefallDuration < MIN_FREEFALL_MS) {
          this.resetEvent();
          return null;
        }

        this.phase = "post-impact";
        this.impactAt = timestamp;
        this.impactMagnitude = g;
        return null;
      }

      if (g >= FREEFALL_THRESHOLD_G) {
        this.resetEvent();
      }

      return null;
    }

    if (timestamp - this.impactAt > MAX_REPOSE_MS) {
      this.resetEvent();
      this.updateBaseline(vector, g);
      return null;
    }

    if (timestamp - this.impactAt < MIN_POST_IMPACT_MS) return null;

    const orientation = normalized(vector);
    if (g < 0.75 || g > 1.25 || !orientation) {
      this.resetStillness();
      return null;
    }

    if (!this.stillnessStartedAt) {
      this.stillnessStartedAt = timestamp;
      this.stillnessVector = orientation;
      this.reposeVectorSum = { ...orientation };
      this.reposeSamples = 1;
    } else {
      if (angleBetween(this.stillnessVector, orientation) > MAX_STILLNESS_ANGLE_CHANGE) {
        this.resetStillness();
        return null;
      }

      this.reposeVectorSum.x += orientation.x;
      this.reposeVectorSum.y += orientation.y;
      this.reposeVectorSum.z += orientation.z;
      this.reposeSamples += 1;
    }

    const averageOrientation = normalized({
      x: this.reposeVectorSum.x / this.reposeSamples,
      y: this.reposeVectorSum.y / this.reposeSamples,
      z: this.reposeVectorSum.z / this.reposeSamples,
    });
    this.postureAngle = angleBetween(this.baseline, averageOrientation);

    if (timestamp - this.stillnessStartedAt >= REPOSE_STILLNESS_MS) {
      if (this.postureAngle >= 60 - 1e-6) {
        const event = {
          detectedAt: timestamp,
          impactMagnitude: this.impactMagnitude,
          postureAngle: Math.round(this.postureAngle),
        };
        this.resetEvent();
        return event;
      }

      this.baseline = averageOrientation;
      this.resetEvent();
    }

    return null;
  }

  updateBaseline(vector, g) {
    if (g < 0.75 || g > 1.25) return;
    const orientation = normalized(vector);
    if (!orientation) return;

    if (!this.baseline) {
      this.baseline = orientation;
      return;
    }

    this.baseline = normalized({
      x: this.baseline.x * 0.98 + orientation.x * 0.02,
      y: this.baseline.y * 0.98 + orientation.y * 0.02,
      z: this.baseline.z * 0.98 + orientation.z * 0.02,
    });
  }

  resetStillness() {
    this.stillnessStartedAt = null;
    this.stillnessVector = null;
    this.reposeVectorSum = { x: 0, y: 0, z: 0 };
    this.reposeSamples = 0;
    this.postureAngle = null;
  }
}

module.exports = {
  FallDetectionEngine,
  thresholds: {
    freefallG: FREEFALL_THRESHOLD_G,
    impactG: IMPACT_THRESHOLD_G,
    minimumFreefallMs: MIN_FREEFALL_MS,
    maximumImpactDelayMs: MAX_IMPACT_DELAY_MS,
    reposeStillnessMs: REPOSE_STILLNESS_MS,
  },
};
