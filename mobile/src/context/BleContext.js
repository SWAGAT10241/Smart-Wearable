import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AppState,
  PermissionsAndroid,
  Platform,
} from "react-native";
import BleManager from "react-native-ble-manager";

import {
  getBleConnectionEnabled,
  getBlePeripheralId,
  saveBlePeripheralId,
  setBleConnectionEnabled,
} from "../lib/storage";
import { devicePairingApi } from "../lib/apiClient";
import {
  MAX_RECONNECT_ATTEMPTS,
  getReconnectDelay,
  getSignalQuality,
} from "../lib/ble/reconnectPolicy";
import {
  TelemetryProtocolError,
  TelemetrySequenceTracker,
  decodeUtf8Bytes,
  parseTelemetryFrame,
} from "../lib/ble/telemetryProtocol";
import {
  encodeAsciiBytes,
  parseAuthorizationChallenge,
  serializeAuthorizationReceipt,
} from "../lib/ble/authorization";
import {
  BleBackgroundPermissionError,
  startBleForegroundService,
  stopBleForegroundService,
} from "../lib/ble/foregroundService";
import { useDevices } from "./DeviceContext";

const SERVICE_UUID = "6f2a0001-7b1c-4d90-a5e2-8c1d3f6a0001";
const TELEMETRY_UUID = "6f2a0002-7b1c-4d90-a5e2-8c1d3f6a0001";
const DEVICE_INFO_UUID = "6f2a0006-7b1c-4d90-a5e2-8c1d3f6a0001";
const AUTHORIZATION_UUID = "6f2a0007-7b1c-4d90-a5e2-8c1d3f6a0001";
const TARGET_ATT_MTU = 515;
const RSSI_POLL_INTERVAL_MS = 5000;
const SCAN_DURATION_SECONDS = 60;
const RESTORE_IDENTIFIER = "com.trailguard.app.ble-central";

const BleContext = createContext(null);

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function normalizeDeviceId(deviceId) {
  return typeof deviceId === "string" ? deviceId.toLowerCase() : "";
}

async function requestBluetoothPermissions() {
  if (Platform.OS !== "android") {
    return;
  }

  const apiLevel = Number(Platform.Version);
  const requiredPermissions =
    apiLevel >= 31
      ? [
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        ]
      : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
  const results = await PermissionsAndroid.requestMultiple(requiredPermissions);
  const denied = requiredPermissions.filter(
    (permission) => results[permission] !== PermissionsAndroid.RESULTS.GRANTED,
  );
  if (denied.length > 0) {
    throw new Error("Bluetooth permission is required to connect to the wearable.");
  }
}

export function BleProvider({ children }) {
  const { selectedDeviceId, loading: devicesLoading } = useDevices();
  const [connectionState, setConnectionState] = useState("idle");
  const [bluetoothState, setBluetoothState] = useState("unknown");
  const [rssi, setRssi] = useState(null);
  const [mtu, setMtu] = useState(null);
  const [latestTelemetry, setLatestTelemetry] = useState(null);
  const [lastError, setLastError] = useState(null);

  const managerPromiseRef = useRef(null);
  const generationRef = useRef(0);
  const peripheralIdRef = useRef(null);
  const telemetryNotificationsActiveRef = useRef(false);
  const telemetrySequenceTrackerRef = useRef(new TelemetrySequenceTracker());
  const desiredConnectionRef = useRef(false);
  const retryAttemptRef = useRef(0);
  const retryExhaustedRef = useRef(false);
  const retryTimerRef = useRef(null);
  const scheduleReconnectRef = useRef(() => {});
  const activeDeviceIdRef = useRef(null);
  const connectionStateRef = useRef(connectionState);
  connectionStateRef.current = connectionState;

  const ensureManagerStarted = useCallback(async () => {
    if (!managerPromiseRef.current) {
      managerPromiseRef.current = BleManager.start({
        showAlert: false,
        logLevel: "none",
        restoreIdentifierKey: RESTORE_IDENTIFIER,
      })
        .then(() => BleManager.checkState())
        .then((state) => {
          setBluetoothState(state);
          return state;
        })
        .catch((error) => {
          managerPromiseRef.current = null;
          throw error;
        });
    }
    return managerPromiseRef.current;
  }, []);

  const connectKnownPeripheral = useCallback(
    async (peripheralId, generation, deviceId) => {
      if (!deviceId) {
        throw new Error("Select an active wearable before connecting.");
      }
      setConnectionState("connecting");
      await ensureManagerStarted();
      const alreadyConnected = await BleManager.isPeripheralConnected(
        peripheralId,
        [],
      );
      if (!alreadyConnected) {
        await BleManager.connect(peripheralId, { autoconnect: false });
      }
      peripheralIdRef.current = peripheralId;

      if (generation !== generationRef.current || !desiredConnectionRef.current) {
        const connected = await BleManager.isPeripheralConnected(
          peripheralId,
          [],
        );
        if (connected) {
          await BleManager.disconnect(peripheralId);
        }
        if (peripheralIdRef.current === peripheralId) {
          peripheralIdRef.current = null;
        }
        return;
      }

      await BleManager.retrieveServices(peripheralId, [SERVICE_UUID]);
      let negotiatedMtu = null;
      let connectionWarning = null;
      if (Platform.OS === "android") {
        try {
          negotiatedMtu = await BleManager.requestMTU(
            peripheralId,
            TARGET_ATT_MTU,
          );
          setMtu(negotiatedMtu);
          if (negotiatedMtu < TARGET_ATT_MTU) {
            connectionWarning = `The wearable negotiated an ATT MTU of ${negotiatedMtu}; 515 bytes are needed for a 512-byte packet.`;
          }
        } catch (error) {
          setMtu(null);
          connectionWarning = `MTU negotiation failed: ${errorMessage(error)}`;
        }
      } else {
        setMtu(null);
      }

      if (generation !== generationRef.current || !desiredConnectionRef.current) {
        return;
      }

      const challengeBytes = await BleManager.read(
        peripheralId,
        SERVICE_UUID,
        AUTHORIZATION_UUID,
      );
      const challenge = parseAuthorizationChallenge(
        decodeUtf8Bytes(challengeBytes),
      );
      if (normalizeDeviceId(challenge.deviceId) !== normalizeDeviceId(deviceId)) {
        throw new Error(
          "The telemetry authorization challenge belongs to another device.",
        );
      }

      const { receipt } = await devicePairingApi.telemetryReceipt(
        challenge.deviceId,
        challenge.challengeId,
        challenge.nonce,
      );
      if (generation !== generationRef.current || !desiredConnectionRef.current) {
        return;
      }

      const receiptBytes = encodeAsciiBytes(
        serializeAuthorizationReceipt(receipt),
      );
      const maximumWriteSize =
        Platform.OS === "android"
          ? Math.max(0, (negotiatedMtu || 23) - 3)
          : await BleManager.getMaximumWriteValueLengthForWithResponse(
              peripheralId,
            );
      if (receiptBytes.length > maximumWriteSize) {
        throw new Error(
          `The telemetry authorization receipt requires ${receiptBytes.length} bytes, but this BLE link supports ${maximumWriteSize}.`,
        );
      }
      await BleManager.write(
        peripheralId,
        SERVICE_UUID,
        AUTHORIZATION_UUID,
        receiptBytes,
        receiptBytes.length,
      );
      if (generation !== generationRef.current || !desiredConnectionRef.current) {
        return;
      }

      await BleManager.startNotification(
        peripheralId,
        SERVICE_UUID,
        TELEMETRY_UUID,
      );
      telemetryNotificationsActiveRef.current = true;

      try {
        await startBleForegroundService();
      } catch (error) {
        if (Platform.OS === "android") {
          const connected = await BleManager.isPeripheralConnected(
            peripheralId,
            [],
          );
          if (connected) {
            await BleManager.disconnect(peripheralId);
          }
        }
        throw error;
      }
      retryAttemptRef.current = 0;
      retryExhaustedRef.current = false;
      setLastError(connectionWarning);
      setConnectionState("connected");
      setRssi(null);
    },
    [ensureManagerStarted],
  );

  const scheduleReconnect = useCallback(() => {
    const peripheralId = peripheralIdRef.current;
    if (
      !desiredConnectionRef.current ||
      !peripheralId ||
      retryTimerRef.current ||
      retryExhaustedRef.current
    ) {
      return;
    }

    const delay = getReconnectDelay(retryAttemptRef.current);
    if (delay === null) {
      retryExhaustedRef.current = true;
      setConnectionState("disconnected");
      setLastError(
        `Unable to reconnect after ${MAX_RECONNECT_ATTEMPTS} attempts. Tap Connect to try again.`,
      );
      stopBleForegroundService().catch((error) => {
        setLastError(`Could not stop background service: ${errorMessage(error)}`);
      });
      return;
    }

    retryAttemptRef.current += 1;
    setConnectionState("reconnecting");
    retryTimerRef.current = setTimeout(async () => {
      retryTimerRef.current = null;
      if (!desiredConnectionRef.current || !peripheralIdRef.current) {
        return;
      }
      const generation = ++generationRef.current;
      try {
        await requestBluetoothPermissions();
        await connectKnownPeripheral(
          peripheralIdRef.current,
          generation,
          activeDeviceIdRef.current,
        );
      } catch (error) {
        if (error instanceof BleBackgroundPermissionError) {
          desiredConnectionRef.current = false;
          peripheralIdRef.current = null;
          setConnectionState("error");
          setLastError(errorMessage(error));
          const deviceId = activeDeviceIdRef.current;
          if (deviceId) {
            setBleConnectionEnabled(deviceId, false).catch((storageError) => {
              setLastError(
                `Could not save BLE preference: ${errorMessage(storageError)}`,
              );
            });
          }
          return;
        }
        setLastError(errorMessage(error));
        scheduleReconnectRef.current();
      }
    }, delay);
  }, [connectKnownPeripheral]);

  scheduleReconnectRef.current = scheduleReconnect;

  const findWearable = useCallback(async () => {
    setConnectionState("scanning");
    return new Promise((resolve, reject) => {
      let settled = false;
      let timeout;
      let subscription;

      const finish = (error, peripheral) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timeout);
        subscription?.remove();
        BleManager.stopScan()
          .then(() => {
            if (error) {
              reject(error);
            } else {
              resolve(peripheral);
            }
          })
          .catch((stopError) => reject(error || stopError));
      };

      subscription = BleManager.onDiscoverPeripheral((peripheral) => {
        const advertisedServices =
          peripheral.advertising?.serviceUUIDs?.map((uuid) =>
            uuid.toLowerCase(),
          ) || [];
        const advertisedName =
          peripheral.name || peripheral.advertising?.localName || "";
        if (
          advertisedServices.includes(SERVICE_UUID) &&
          advertisedName.toUpperCase() === "TG"
        ) {
          finish(null, peripheral);
        }
      });
      timeout = setTimeout(
        () =>
          finish(
            new Error(
              "Wearable not found. Press its pairing button and try again.",
            ),
          ),
        SCAN_DURATION_SECONDS * 1000,
      );

      BleManager.scan({
        serviceUUIDs: [SERVICE_UUID],
        seconds: SCAN_DURATION_SECONDS,
        allowDuplicates: false,
      }).catch((error) => finish(error));
    });
  }, []);

  const discoverAndVerifyPeripheral = useCallback(
    async (deviceId, generation) => {
      const peripheral = await findWearable();
      if (generation !== generationRef.current) {
        throw new Error("BLE connection request was cancelled.");
      }

      setConnectionState("connecting");
      await BleManager.connect(peripheral.id, { autoconnect: false });
      peripheralIdRef.current = peripheral.id;
      await BleManager.retrieveServices(peripheral.id, [SERVICE_UUID]);

      const infoBytes = await BleManager.read(
        peripheral.id,
        SERVICE_UUID,
        DEVICE_INFO_UUID,
      );
      const info = JSON.parse(decodeUtf8Bytes(infoBytes));
      if (
        normalizeDeviceId(info.deviceId) !== normalizeDeviceId(deviceId)
      ) {
        await BleManager.disconnect(peripheral.id);
        peripheralIdRef.current = null;
        throw new Error(
          "The nearby wearable does not match the selected device ID.",
        );
      }

      if (generation !== generationRef.current) {
        await BleManager.disconnect(peripheral.id);
        peripheralIdRef.current = null;
        throw new Error("BLE connection request was cancelled.");
      }

      if (Platform.OS === "android") {
        await BleManager.createBond(peripheral.id);
      }

      await saveBlePeripheralId(deviceId, peripheral.id);
      return peripheral.id;
    },
    [findWearable],
  );

  const connect = useCallback(async () => {
    if (!selectedDeviceId) {
      throw new Error("Select an active wearable before connecting.");
    }

    desiredConnectionRef.current = true;
    retryAttemptRef.current = 0;
    retryExhaustedRef.current = false;
    setLastError(null);
    await setBleConnectionEnabled(selectedDeviceId, true);

    try {
      await requestBluetoothPermissions();
      await ensureManagerStarted();

      const generation = ++generationRef.current;
      let peripheralId = await getBlePeripheralId(selectedDeviceId);
      if (!peripheralId) {
        peripheralId = await discoverAndVerifyPeripheral(
          selectedDeviceId,
          generation,
        );
      }
      peripheralIdRef.current = peripheralId;
      await connectKnownPeripheral(peripheralId, generation, selectedDeviceId);
    } catch (error) {
      setLastError(errorMessage(error));
      if (error instanceof BleBackgroundPermissionError) {
        desiredConnectionRef.current = false;
        peripheralIdRef.current = null;
        await setBleConnectionEnabled(selectedDeviceId, false);
        await stopBleForegroundService();
        setConnectionState("error");
        throw error;
      }

      const savedPeripheralId = await getBlePeripheralId(selectedDeviceId);
      if (savedPeripheralId && savedPeripheralId === peripheralIdRef.current) {
        scheduleReconnectRef.current();
      } else {
        desiredConnectionRef.current = false;
        const peripheralId = peripheralIdRef.current;
        peripheralIdRef.current = null;
        telemetryNotificationsActiveRef.current = false;
        if (peripheralId) {
          const connected = await BleManager.isPeripheralConnected(
            peripheralId,
            [],
          );
          if (connected) {
            await BleManager.disconnect(peripheralId);
          }
        }
        await setBleConnectionEnabled(selectedDeviceId, false);
        await stopBleForegroundService();
        setConnectionState("error");
        throw error;
      }
    }
  }, [
    connectKnownPeripheral,
    discoverAndVerifyPeripheral,
    ensureManagerStarted,
    selectedDeviceId,
  ]);

  const disconnect = useCallback(async () => {
    desiredConnectionRef.current = false;
    retryExhaustedRef.current = true;
    generationRef.current += 1;
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }

    const peripheralId = peripheralIdRef.current;
    peripheralIdRef.current = null;
    if (selectedDeviceId) {
      await setBleConnectionEnabled(selectedDeviceId, false);
    }
    await stopBleForegroundService();
    if (peripheralId) {
      const connected = await BleManager.isPeripheralConnected(peripheralId, []);
      if (connected) {
        await BleManager.disconnect(peripheralId);
      }
    }
    telemetryNotificationsActiveRef.current = false;
    setConnectionState("disconnected");
    setRssi(null);
    setMtu(null);
    setLatestTelemetry(null);
    setLastError(null);
  }, [selectedDeviceId]);

  useEffect(() => {
    const stateSubscription = BleManager.onDidUpdateState(({ state }) => {
      setBluetoothState(state);
      if (state === "on" && desiredConnectionRef.current) {
        if (connectionStateRef.current !== "connected") {
          scheduleReconnectRef.current();
        }
      }
      if (state === "off" && desiredConnectionRef.current) {
        setConnectionState("reconnecting");
      }
    });
    const disconnectSubscription = BleManager.onDisconnectPeripheral(
      ({ peripheral }) => {
        if (peripheral === peripheralIdRef.current) {
          telemetryNotificationsActiveRef.current = false;
          setRssi(null);
          setLatestTelemetry(null);
          if (desiredConnectionRef.current) {
            scheduleReconnectRef.current();
          } else {
            setConnectionState("disconnected");
          }
        }
      },
    );
    const telemetrySubscription = BleManager.onDidUpdateValueForCharacteristic(
      ({ peripheral, characteristic, value }) => {
        if (
          peripheral !== peripheralIdRef.current ||
          typeof characteristic !== "string" ||
          characteristic.toLowerCase() !== TELEMETRY_UUID ||
          !telemetryNotificationsActiveRef.current
        ) {
          return;
        }

        try {
          const frame = parseTelemetryFrame(value);
          if (
            normalizeDeviceId(frame.deviceId) !==
            normalizeDeviceId(activeDeviceIdRef.current)
          ) {
            setLastError("A telemetry packet came from a different device.");
            return;
          }
          const result = telemetrySequenceTrackerRef.current.push(frame);
          if (result.status === "gap_too_large") {
            setLastError("Telemetry packets arrived with an excessive sequence gap.");
            return;
          }
          for (const orderedFrame of result.delivered) {
            setLatestTelemetry(orderedFrame);
          }
        } catch (error) {
          setLastError(
            error instanceof TelemetryProtocolError
              ? `Invalid telemetry packet: ${error.message}`
              : errorMessage(error),
          );
        }
      },
    );
    const restoreSubscription = BleManager.onCentralManagerWillRestoreState(
      ({ peripherals = [] }) => {
        const restored = peripherals.find(
          (peripheral) => peripheral.id === peripheralIdRef.current,
        );
        if (restored && desiredConnectionRef.current) {
          setConnectionState("restoring");
        }
      },
    );

    ensureManagerStarted().catch((error) => {
      setLastError(`Bluetooth initialization failed: ${errorMessage(error)}`);
      setConnectionState("error");
    });

    return () => {
      stateSubscription.remove();
      disconnectSubscription.remove();
      telemetrySubscription.remove();
      restoreSubscription.remove();
    };
  }, [ensureManagerStarted]);

  useEffect(() => {
    if (devicesLoading) {
      return undefined;
    }

    let active = true;
    const previousDeviceId = activeDeviceIdRef.current;
    activeDeviceIdRef.current = selectedDeviceId;

    async function restoreConnection() {
      if (previousDeviceId && previousDeviceId !== selectedDeviceId) {
        desiredConnectionRef.current = false;
        generationRef.current += 1;
        if (retryTimerRef.current) {
          clearTimeout(retryTimerRef.current);
          retryTimerRef.current = null;
        }
        const previousPeripheralId = peripheralIdRef.current;
        peripheralIdRef.current = null;
        telemetryNotificationsActiveRef.current = false;
        setLatestTelemetry(null);
        await stopBleForegroundService();
        if (previousPeripheralId) {
          const connected = await BleManager.isPeripheralConnected(
            previousPeripheralId,
            [],
          );
          if (connected) {
            await BleManager.disconnect(previousPeripheralId);
          }
        }
        if (!selectedDeviceId) {
          await setBleConnectionEnabled(previousDeviceId, false);
        }
      }

      if (!selectedDeviceId) {
        setConnectionState("idle");
        return;
      }

      const enabled = await getBleConnectionEnabled(selectedDeviceId);
      const peripheralId = await getBlePeripheralId(selectedDeviceId);
      if (!active || !enabled || !peripheralId) {
        return;
      }

      desiredConnectionRef.current = true;
      peripheralIdRef.current = peripheralId;
      setConnectionState("restoring");
      try {
        await requestBluetoothPermissions();
        await ensureManagerStarted();
        const generation = ++generationRef.current;
        await connectKnownPeripheral(peripheralId, generation, selectedDeviceId);
      } catch (error) {
        if (active) {
          if (error instanceof BleBackgroundPermissionError) {
            desiredConnectionRef.current = false;
            peripheralIdRef.current = null;
            await setBleConnectionEnabled(selectedDeviceId, false);
            setConnectionState("error");
            setLastError(errorMessage(error));
            return;
          }
          setLastError(errorMessage(error));
          scheduleReconnectRef.current();
        }
      }
    }

    restoreConnection().catch((error) => {
      if (active) {
        setLastError(errorMessage(error));
        setConnectionState("error");
      }
    });

    return () => {
      active = false;
    };
  }, [connectKnownPeripheral, devicesLoading, ensureManagerStarted, selectedDeviceId]);

  useEffect(() => {
    const peripheralId = peripheralIdRef.current;
    if (connectionState !== "connected" || !peripheralId) {
      return undefined;
    }

    let active = true;
    const pollRssi = async () => {
      try {
        const value = await BleManager.readRSSI(peripheralId);
        if (active) {
          setRssi(value);
        }
      } catch (error) {
        if (active) {
          setRssi(null);
          setLastError(`RSSI read failed: ${errorMessage(error)}`);
        }
      }
    };
    pollRssi();
    const interval = setInterval(pollRssi, RSSI_POLL_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [connectionState]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", async (state) => {
      const peripheralId = peripheralIdRef.current;
      if (
        state !== "active" ||
        !desiredConnectionRef.current ||
        !peripheralId ||
        retryExhaustedRef.current
      ) {
        return;
      }

      try {
        const connected = await BleManager.isPeripheralConnected(
          peripheralId,
          [],
        );
        if (!connected) {
          scheduleReconnectRef.current();
        }
      } catch (error) {
        setLastError(`Connection restoration check failed: ${errorMessage(error)}`);
      }
    });
    return () => subscription.remove();
  }, []);

  const signalQuality = getSignalQuality(rssi);
  const mtuLabel =
    Platform.OS === "ios"
      ? "Managed by iOS"
      : mtu === null
        ? "Not negotiated"
        : `${mtu} bytes`;

  return (
    <BleContext.Provider
      value={{
        connectionState,
        bluetoothState,
        rssi,
        signalQuality,
        mtu,
        mtuLabel,
        latestTelemetry,
        lastError,
        connect,
        disconnect,
      }}
    >
      {children}
    </BleContext.Provider>
  );
}

export function useBle() {
  const context = useContext(BleContext);
  if (!context) {
    throw new Error("useBle must be used inside BleProvider.");
  }
  return context;
}
