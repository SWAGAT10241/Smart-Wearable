import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { StyleSheet, Text, View } from "react-native";
import { Accelerometer } from "expo-sensors";
import * as Location from "expo-location";
import { useAuth } from "./AuthContext";
import { useDevices } from "./DeviceContext";
import { useLiveData } from "./LiveDataContext";
import { emergencyApi } from "../lib/apiClient";
import { encryptDossier } from "../lib/encryptDossier";
import { FallDetectionEngine } from "../lib/fallDetection";
import {
  appendTelemetryMinute,
  getRecentTelemetry,
  prepareTelemetryStore,
} from "../lib/telemetryDossierStore";

const EdgeRiskContext = createContext(null);
const SENSOR_INTERVAL_MS = 20;
const TELEMETRY_INTERVAL_MS = 60 * 1000;

function numberOrNull(value) {
  if (value == null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function round(value, places = 2) {
  if (value == null) return null;
  const multiplier = 10 ** places;
  return Math.round(value * multiplier) / multiplier;
}

async function getEmergencyLocation(currentLocation) {
  const latitude = numberOrNull(currentLocation?.latitude);
  const longitude = numberOrNull(currentLocation?.longitude);
  if (latitude != null && longitude != null) {
    return {
      latitude,
      longitude,
      accuracy: numberOrNull(currentLocation?.accuracy),
      altitude: numberOrNull(currentLocation?.altitude),
    };
  }

  let permission = await Location.getForegroundPermissionsAsync();
  if (permission.status !== "granted") {
    permission = await Location.requestForegroundPermissionsAsync();
  }
  if (permission.status !== "granted") {
    throw new Error("Location permission is required to send the emergency alert.");
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
    altitude: position.coords.altitude,
  };
}

export function EdgeRiskProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const { selectedDeviceId } = useDevices();
  const { vitals, environment, location } = useLiveData();
  const [activeFall, setActiveFall] = useState(null);
  const [sensorError, setSensorError] = useState(null);
  const activeFallRef = useRef(null);
  const dataRef = useRef({ vitals, environment, location });
  const engineRef = useRef(new FallDetectionEngine());
  const bucketRef = useRef(null);
  const writesRef = useRef(Promise.resolve());
  const flushBucketRef = useRef(null);
  const dispatchingRef = useRef(false);

  dataRef.current = { vitals, environment, location };

  const userId = user?._id || user?.id || user?.userId;
  const storageIdentity =
    isAuthenticated && userId && selectedDeviceId
      ? `${userId}:${selectedDeviceId}`
      : null;

  const dismissFall = useCallback(() => {
    activeFallRef.current = null;
    dispatchingRef.current = false;
    engineRef.current.dismiss();
    setActiveFall(null);
  }, []);

  const dispatchEmergency = useCallback(async () => {
    if (!activeFallRef.current) {
      throw new Error("There is no active fall alert to dispatch.");
    }
    if (dispatchingRef.current) return;

    dispatchingRef.current = true;
    try {
      await flushBucketRef.current?.();
      await writesRef.current;
      const current = dataRef.current;
      const locationSnapshot = await getEmergencyLocation(current.location);
      let encryptedDossier;
      let dossierError;
      try {
        const samples = await getRecentTelemetry(storageIdentity);
        if (samples.length === 0) {
          throw new Error("No pre-incident telemetry is available.");
        }

        const serverKey = await emergencyApi.dossierKey();
        encryptedDossier = await encryptDossier(
          { version: 1, samples },
          serverKey,
        );
      } catch (error) {
        dossierError = error;
        console.error("Could not attach the encrypted emergency dossier:", error);
      }

      await emergencyApi.createSession({
        deviceId: selectedDeviceId,
        triggerType: "fall_confirmed",
        location: locationSnapshot,
        vitalsSummary: {
          heartRate: numberOrNull(current.vitals?.heartRate),
          spo2: numberOrNull(current.vitals?.spo2),
          temperature: numberOrNull(current.vitals?.temperature),
          batteryLevel: numberOrNull(current.vitals?.batteryLevel),
        },
        initialRisk: {
          riskLevel: "high",
          category: "fall_detected",
          confidenceScore: 0.9,
          sensorSnapshot: {
            impactMagnitude: activeFallRef.current.impactMagnitude,
            postureAngle: activeFallRef.current.postureAngle,
            detectedAt: activeFallRef.current.detectedAt,
          },
        },
        ...(encryptedDossier ? { encryptedDossier } : {}),
      });

      dismissFall();
      return {
        dossierAttached: Boolean(encryptedDossier),
        dossierError: dossierError?.message,
      };
    } catch (error) {
      dispatchingRef.current = false;
      throw error;
    }
  }, [dismissFall, selectedDeviceId, storageIdentity]);

  useEffect(() => {
    let disposed = false;
    let subscription;
    let storeAvailable = false;
    const engine = engineRef.current;
    const identity = storageIdentity;
    bucketRef.current = null;
    setSensorError(null);
    dismissFall();

    if (!identity) {
      return () => {
        disposed = true;
      };
    }

    function queueBucket() {
      const bucket = bucketRef.current;
      if (!bucket || bucket.count === 0) return Promise.resolve();

      bucketRef.current = null;
      if (!storeAvailable) return Promise.resolve();

      const latest = dataRef.current;
      const vitalsSnapshot = latest.vitals || {};
      const environmentSnapshot = latest.environment || {};
      const locationSnapshot = latest.location || {};
      const sample = [
        Math.floor(bucket.startedAt / 60000) * 60000,
        round(bucket.sumMagnitude / bucket.count),
        round(bucket.maxMagnitude),
        round(engine.getSnapshot().postureAngle, 0),
        round(numberOrNull(vitalsSnapshot.heartRate), 0),
        round(numberOrNull(vitalsSnapshot.spo2), 0),
        round(
          numberOrNull(
            vitalsSnapshot.temperature ?? environmentSnapshot.temperature,
          ),
        ),
        round(numberOrNull(vitalsSnapshot.batteryLevel), 0),
        round(numberOrNull(locationSnapshot.latitude), 6),
        round(numberOrNull(locationSnapshot.longitude), 6),
        round(numberOrNull(locationSnapshot.altitude)),
        round(numberOrNull(environmentSnapshot.humidity)),
      ];

      writesRef.current = writesRef.current
        .then(() => appendTelemetryMinute(identity, sample))
        .then(() => {
          if (!disposed) setSensorError(null);
        })
        .catch((error) => {
          if (!disposed) setSensorError(error.message);
          console.error("Failed to persist encrypted fall telemetry:", error);
        });
      return writesRef.current;
    }

    flushBucketRef.current = queueBucket;

    async function startSensor() {
      try {
        await prepareTelemetryStore(identity);
        storeAvailable = true;
      } catch (error) {
        if (!disposed) setSensorError(error.message);
        console.error("Encrypted fall telemetry storage is unavailable:", error);
      }
      if (disposed) return;

      const available = await Accelerometer.isAvailableAsync();
      if (!available) {
        throw new Error("This device does not provide an accelerometer.");
      }

      Accelerometer.setUpdateInterval(SENSOR_INTERVAL_MS);
      subscription = Accelerometer.addListener((reading) => {
        const timestamp = Date.now();
        const event = engine.addSample(reading, timestamp);
        const magnitudeG = Math.sqrt(
          reading.x * reading.x + reading.y * reading.y + reading.z * reading.z,
        );

        if (!bucketRef.current) {
          bucketRef.current = {
            startedAt: timestamp,
            count: 0,
            sumMagnitude: 0,
            maxMagnitude: 0,
          };
        }
        bucketRef.current.count += 1;
        bucketRef.current.sumMagnitude += magnitudeG;
        bucketRef.current.maxMagnitude = Math.max(
          bucketRef.current.maxMagnitude,
          magnitudeG,
        );

        if (timestamp - bucketRef.current.startedAt >= TELEMETRY_INTERVAL_MS) {
          queueBucket();
        }

        if (event && !activeFallRef.current) {
          activeFallRef.current = event;
          setActiveFall(event);
          queueBucket();
        }
      });
    }

    startSensor().catch((error) => {
      if (!disposed) setSensorError(error.message);
      console.error("Failed to start on-device fall detection:", error);
    });

    return () => {
      disposed = true;
      subscription?.remove();
      flushBucketRef.current = null;
      bucketRef.current = null;
      engine.dismiss();
    };
  }, [dismissFall, storageIdentity]);

  const value = useMemo(
    () => ({
      activeFall,
      sensorError,
      dismissFall,
      dispatchEmergency,
    }),
    [activeFall, sensorError, dismissFall, dispatchEmergency],
  );

  return (
    <EdgeRiskContext.Provider value={value}>
      <View style={styles.root}>
        {children}
        {sensorError ? (
          <View style={styles.errorBanner}>
            <Text accessibilityRole="alert" style={styles.errorText}>
              Edge-risk service warning: {sensorError}
            </Text>
          </View>
        ) : null}
      </View>
    </EdgeRiskContext.Provider>
  );
}

export function useEdgeRisk() {
  const context = useContext(EdgeRiskContext);
  if (!context) {
    throw new Error("useEdgeRisk must be used inside EdgeRiskProvider.");
  }
  return context;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  errorBanner: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "#7f1d1d",
    zIndex: 1000,
  },
  errorText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
});
