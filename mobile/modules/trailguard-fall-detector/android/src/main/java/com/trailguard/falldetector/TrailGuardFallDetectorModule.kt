package com.trailguard.falldetector

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlin.math.acos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sqrt

private data class Vec3(val x: Double, val y: Double, val z: Double) {
  val magnitude: Double
    get() = sqrt(x * x + y * y + z * z)

  fun normalized(): Vec3? {
    val len = magnitude
    if (len <= 0.0) return null
    return Vec3(x / len, y / len, z / len)
  }

  companion object {
    fun angleDegrees(first: Vec3?, second: Vec3?): Double {
      if (first == null || second == null) return 0.0
      val dot = max(-1.0, min(1.0, first.x * second.x + first.y * second.y + first.z * second.z))
      return acos(dot) * 180.0 / Math.PI
    }
  }
}

private class NativeFallEngine {
  private val freefallThresholdG = 0.5
  private val impactThresholdG = 3.0
  private val minFreefallMs = 80L
  private val maxImpactDelayMs = 1500L
  private val minPostImpactMs = 250L
  private val reposeStillnessMs = 3000L
  private val maxReposeMs = 15000L
  private val maxStillnessAngleChange = 12.0
  private val postureThresholdDeg = 60.0 - 1e-6

  private var phase = "monitoring"
  private var baseline: Vec3? = null
  private var freefallStartedAt: Long? = null
  private var impactAt: Long? = null
  private var impactMagnitude: Double? = null
  private var stillnessStartedAt: Long? = null
  private var stillnessVector: Vec3? = null
  private var reposeSumX = 0.0
  private var reposeSumY = 0.0
  private var reposeSumZ = 0.0
  private var reposeSamples = 0
  private var postureAngle: Double? = null

  fun resetEvent() {
    phase = "monitoring"
    freefallStartedAt = null
    impactAt = null
    impactMagnitude = null
    resetStillness()
  }

  private fun resetStillness() {
    stillnessStartedAt = null
    stillnessVector = null
    reposeSumX = 0.0
    reposeSumY = 0.0
    reposeSumZ = 0.0
    reposeSamples = 0
    postureAngle = null
  }

  fun snapshot(): Map<String, Any?> = mapOf(
    "phase" to phase,
    "postureAngle" to postureAngle,
  )

  fun addSample(vector: Vec3, timestampMs: Long): Map<String, Any>? {
    val g = vector.magnitude
    if (!g.isFinite()) return null

    if (phase == "monitoring") {
      if (g < freefallThresholdG) {
        phase = "freefall"
        freefallStartedAt = timestampMs
        return null
      }
      updateBaseline(vector, g)
      return null
    }

    if (phase == "freefall") {
      val started = freefallStartedAt ?: timestampMs
      val freefallDuration = timestampMs - started
      if (freefallDuration > maxImpactDelayMs) {
        resetEvent()
        updateBaseline(vector, g)
        return null
      }

      if (g > impactThresholdG) {
        if (freefallDuration < minFreefallMs) {
          resetEvent()
          return null
        }
        phase = "post-impact"
        impactAt = timestampMs
        impactMagnitude = g
        return null
      }

      if (g >= freefallThresholdG) {
        resetEvent()
      }
      return null
    }

    val impactTime = impactAt ?: timestampMs
    if (timestampMs - impactTime > maxReposeMs) {
      resetEvent()
      updateBaseline(vector, g)
      return null
    }
    if (timestampMs - impactTime < minPostImpactMs) {
      return null
    }

    val orientation = if (g in 0.75..1.25) vector.normalized() else null
    if (orientation == null) {
      resetStillness()
      return null
    }

    if (stillnessStartedAt == null) {
      stillnessStartedAt = timestampMs
      stillnessVector = orientation
      reposeSumX = orientation.x
      reposeSumY = orientation.y
      reposeSumZ = orientation.z
      reposeSamples = 1
    } else {
      if (Vec3.angleDegrees(stillnessVector, orientation) > maxStillnessAngleChange) {
        resetStillness()
        return null
      }
      reposeSumX += orientation.x
      reposeSumY += orientation.y
      reposeSumZ += orientation.z
      reposeSamples += 1
    }

    val avg = Vec3(
      reposeSumX / reposeSamples,
      reposeSumY / reposeSamples,
      reposeSumZ / reposeSamples,
    ).normalized()
    val angle = Vec3.angleDegrees(baseline, avg)
    postureAngle = angle

    val stillStart = stillnessStartedAt ?: return null
    if (timestampMs - stillStart >= reposeStillnessMs) {
      if (angle >= postureThresholdDeg) {
        val event = mapOf(
          "detectedAt" to timestampMs.toDouble(),
          "impactMagnitude" to (impactMagnitude ?: g),
          "postureAngle" to angle.roundToInt(),
          "source" to "native-kotlin",
        )
        resetEvent()
        return event
      }
      baseline = avg
      resetEvent()
    }

    return null
  }

  private fun updateBaseline(vector: Vec3, g: Double) {
    if (g !in 0.75..1.25) return
    val orientation = vector.normalized() ?: return
    val current = baseline
    baseline = if (current == null) {
      orientation
    } else {
      Vec3(
        current.x * 0.98 + orientation.x * 0.02,
        current.y * 0.98 + orientation.y * 0.02,
        current.z * 0.98 + orientation.z * 0.02,
      ).normalized()
    }
  }
}

class TrailGuardFallDetectorModule : Module(), SensorEventListener {
  private val engine = NativeFallEngine()
  private var sensorManager: SensorManager? = null
  private var accelerometer: Sensor? = null
  private var isMonitoring = false

  private fun ensureSensors() {
    if (sensorManager != null) return
    val ctx = appContext.reactContext ?: return
    val mgr = ctx.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
    sensorManager = mgr
    accelerometer = mgr?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
  }

  override fun definition() = ModuleDefinition {
    Name("TrailGuardFallDetector")
    Events("onFallDetected")

    Function("isAvailable") {
      ensureSensors()
      accelerometer != null
    }

    Function("getSnapshot") {
      engine.snapshot()
    }

    Function("dismiss") {
      engine.resetEvent()
    }

    Function("startMonitoring") { intervalMs: Double? ->
      ensureSensors()
      val mgr = sensorManager ?: return@Function false
      val sensor = accelerometer ?: return@Function false
      if (isMonitoring) return@Function true

      val clampedUs = (max(10.0, min(200.0, intervalMs ?: 20.0)) * 1000.0).toInt()
      val registered = mgr.registerListener(this@TrailGuardFallDetectorModule, sensor, clampedUs)
      isMonitoring = registered
      registered
    }

    Function("stopMonitoring") {
      sensorManager?.unregisterListener(this@TrailGuardFallDetectorModule)
      isMonitoring = false
      engine.resetEvent()
    }

    OnDestroy {
      sensorManager?.unregisterListener(this@TrailGuardFallDetectorModule)
      isMonitoring = false
    }
  }

  override fun onSensorChanged(event: SensorEvent?) {
    val values = event?.values ?: return
    if (values.size < 3) return
    // Normalize Android m/s^2 readings to g-units to match JS thresholds.
    val sample = Vec3(
      values[0].toDouble() / SensorManager.GRAVITY_EARTH,
      values[1].toDouble() / SensorManager.GRAVITY_EARTH,
      values[2].toDouble() / SensorManager.GRAVITY_EARTH,
    )
    val nowMs = System.currentTimeMillis()
    val detected = engine.addSample(sample, nowMs)
    if (detected != null) {
      sendEvent("onFallDetected", detected)
    }
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {
    // No action required.
  }
}
