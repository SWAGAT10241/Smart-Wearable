/**
 * Cross-platform TrailGuard Fall Detector bridge.
 * Uses native Swift (iOS CoreMotion) / Kotlin (Android SensorManager) when compiled
 * inside an Expo dev/production build, and falls back gracefully to the validated
 * JS FallDetectionEngine in Expo Go or Node test environments.
 */
const { FallDetectionEngine, thresholds } = require("../../../src/lib/fallDetection");

let nativeModule = null;
try {
  const { requireOptionalNativeModule } = require("expo-modules-core");
  nativeModule = requireOptionalNativeModule("TrailGuardFallDetector");
} catch {
  nativeModule = null;
}

const isNativeAvailable = () => {
  if (!nativeModule || typeof nativeModule.isAvailable !== "function") {
    return false;
  }
  try {
    return Boolean(nativeModule.isAvailable());
  } catch {
    return false;
  }
};

function createFallDetector() {
  const jsFallback = new FallDetectionEngine();

  return {
    mode: isNativeAvailable() ? "native" : "js-fallback",
    thresholds,
    start(onFallDetected, intervalMs = 20) {
      if (isNativeAvailable()) {
        const subscription =
          typeof nativeModule.addListener === "function"
            ? nativeModule.addListener("onFallDetected", onFallDetected)
            : null;
        const started = Boolean(nativeModule.startMonitoring(intervalMs));
        if (!started && subscription && typeof subscription.remove === "function") {
          subscription.remove();
        }
        return {
          started,
          mode: started ? "native" : "js-fallback",
          stop() {
            if (subscription && typeof subscription.remove === "function") {
              subscription.remove();
            }
            if (started) {
              nativeModule.stopMonitoring();
            }
          },
        };
      }

      return {
        started: false,
        mode: "js-fallback",
        addSample(sample, timestamp) {
          const event = jsFallback.addSample(sample, timestamp);
          if (event && typeof onFallDetected === "function") {
            onFallDetected({ ...event, source: "js-fallback" });
          }
          return event;
        },
        stop() {
          jsFallback.dismiss();
        },
      };
    },
    dismiss() {
      if (isNativeAvailable()) {
        nativeModule.dismiss();
      } else {
        jsFallback.dismiss();
      }
    },
    getSnapshot() {
      if (isNativeAvailable()) {
        return nativeModule.getSnapshot();
      }
      return jsFallback.getSnapshot();
    },
  };
}

module.exports = {
  createFallDetector,
  isNativeAvailable,
  thresholds,
};
