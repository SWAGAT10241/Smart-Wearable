import CoreMotion
import ExpoModulesCore
import Foundation

private struct Vec3 {
  var x: Double
  var y: Double
  var z: Double

  var magnitude: Double {
    sqrt(x * x + y * y + z * z)
  }

  func normalized() -> Vec3? {
    let len = magnitude
    guard len > 0 else { return nil }
    return Vec3(x: x / len, y: y / len, z: z / len)
  }

  static func angleDegrees(_ a: Vec3?, _ b: Vec3?) -> Double {
    guard let a = a, let b = b else { return 0 }
    let dot = max(-1.0, min(1.0, a.x * b.x + a.y * b.y + a.z * b.z))
    return acos(dot) * 180.0 / Double.pi
  }
}

private final class NativeFallEngine {
  private let freefallThresholdG = 0.5
  private let impactThresholdG = 3.0
  private let minFreefallMs = 80.0
  private let maxImpactDelayMs = 1500.0
  private let minPostImpactMs = 250.0
  private let reposeStillnessMs = 3000.0
  private let maxReposeMs = 15000.0
  private let maxStillnessAngleChange = 12.0
  private let postureThresholdDeg = 60.0 - 1e-6

  private var phase = "monitoring"
  private var baseline: Vec3?
  private var freefallStartedAt: Double?
  private var impactAt: Double?
  private var impactMagnitude: Double?
  private var stillnessStartedAt: Double?
  private var stillnessVector: Vec3?
  private var reposeVectorSum = Vec3(x: 0, y: 0, z: 0)
  private var reposeSamples = 0
  private var postureAngle: Double?

  func resetEvent() {
    phase = "monitoring"
    freefallStartedAt = nil
    impactAt = nil
    impactMagnitude = nil
    resetStillness()
  }

  func resetStillness() {
    stillnessStartedAt = nil
    stillnessVector = nil
    reposeVectorSum = Vec3(x: 0, y: 0, z: 0)
    reposeSamples = 0
    postureAngle = nil
  }

  func snapshot() -> [String: Any] {
    var result: [String: Any] = ["phase": phase]
    if let angle = postureAngle {
      result["postureAngle"] = angle
    }
    return result
  }

  func addSample(_ vector: Vec3, timestampMs: Double) -> [String: Any]? {
    let g = vector.magnitude
    guard g.isFinite && timestampMs.isFinite else { return nil }

    if phase == "monitoring" {
      if g < freefallThresholdG {
        phase = "freefall"
        freefallStartedAt = timestampMs
        return nil
      }
      updateBaseline(vector, g: g)
      return nil
    }

    if phase == "freefall" {
      let started = freefallStartedAt ?? timestampMs
      let freefallDuration = timestampMs - started
      if freefallDuration > maxImpactDelayMs {
        resetEvent()
        updateBaseline(vector, g: g)
        return nil
      }

      if g > impactThresholdG {
        if freefallDuration < minFreefallMs {
          resetEvent()
          return nil
        }
        phase = "post-impact"
        impactAt = timestampMs
        impactMagnitude = g
        return nil
      }

      if g >= freefallThresholdG {
        resetEvent()
      }
      return nil
    }

    let impactTime = impactAt ?? timestampMs
    if timestampMs - impactTime > maxReposeMs {
      resetEvent()
      updateBaseline(vector, g: g)
      return nil
    }

    if timestampMs - impactTime < minPostImpactMs {
      return nil
    }

    guard g >= 0.75 && g <= 1.25, let orientation = vector.normalized() else {
      resetStillness()
      return nil
    }

    if stillnessStartedAt == nil {
      stillnessStartedAt = timestampMs
      stillnessVector = orientation
      reposeVectorSum = orientation
      reposeSamples = 1
    } else {
      if Vec3.angleDegrees(stillnessVector, orientation) > maxStillnessAngleChange {
        resetStillness()
        return nil
      }
      reposeVectorSum.x += orientation.x
      reposeVectorSum.y += orientation.y
      reposeVectorSum.z += orientation.z
      reposeSamples += 1
    }

    let avg = Vec3(
      x: reposeVectorSum.x / Double(reposeSamples),
      y: reposeVectorSum.y / Double(reposeSamples),
      z: reposeVectorSum.z / Double(reposeSamples)
    ).normalized()

    let angle = Vec3.angleDegrees(baseline, avg)
    postureAngle = angle

    if let stillStart = stillnessStartedAt, timestampMs - stillStart >= reposeStillnessMs {
      if angle >= postureThresholdDeg {
        let event: [String: Any] = [
          "detectedAt": timestampMs,
          "impactMagnitude": impactMagnitude ?? g,
          "postureAngle": Int(angle.rounded()),
          "source": "native-swift",
        ]
        resetEvent()
        return event
      }
      baseline = avg
      resetEvent()
    }

    return nil
  }

  private func updateBaseline(_ vector: Vec3, g: Double) {
    guard g >= 0.75 && g <= 1.25, let orientation = vector.normalized() else { return }
    guard let current = baseline else {
      baseline = orientation
      return
    }
    baseline = Vec3(
      x: current.x * 0.98 + orientation.x * 0.02,
      y: current.y * 0.98 + orientation.y * 0.02,
      z: current.z * 0.98 + orientation.z * 0.02
    ).normalized()
  }
}

public class TrailGuardFallDetectorModule: Module {
  private let motionManager = CMMotionManager()
  private let queue = OperationQueue()
  private let engine = NativeFallEngine()
  private var isMonitoring = false

  public func definition() -> ModuleDefinition {
    Name("TrailGuardFallDetector")
    Events("onFallDetected")

    Function("isAvailable") { () -> Bool in
      return self.motionManager.isAccelerometerAvailable
    }

    Function("getSnapshot") { () -> [String: Any] in
      return self.engine.snapshot()
    }

    Function("dismiss") {
      self.engine.resetEvent()
    }

    Function("startMonitoring") { (intervalMs: Double?) -> Bool in
      guard self.motionManager.isAccelerometerAvailable else { return false }
      if self.isMonitoring { return true }

      let clampedMs = max(10.0, min(200.0, intervalMs ?? 20.0))
      self.motionManager.accelerometerUpdateInterval = clampedMs / 1000.0
      self.queue.name = "com.trailguard.falldetector.motion"
      self.queue.maxConcurrentOperationCount = 1
      self.isMonitoring = true

      self.motionManager.startAccelerometerUpdates(to: self.queue) { [weak self] data, _ in
        guard let self = self, let accel = data?.acceleration else { return }
        let sample = Vec3(x: accel.x, y: accel.y, z: accel.z)
        let nowMs = Date().timeIntervalSince1970 * 1000.0
        if let event = self.engine.addSample(sample, timestampMs: nowMs) {
          self.sendEvent("onFallDetected", event)
        }
      }
      return true
    }

    Function("stopMonitoring") {
      self.motionManager.stopAccelerometerUpdates()
      self.isMonitoring = false
      self.engine.resetEvent()
    }

    OnDestroy {
      self.motionManager.stopAccelerometerUpdates()
      self.isMonitoring = false
    }
  }
}
