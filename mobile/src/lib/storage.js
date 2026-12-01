import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "trailguard_token";
const DEVICE_KEY = "trailguard_selected_device";
const BLE_PERIPHERAL_KEY = "trailguard_ble_peripheral:";
const BLE_ENABLED_KEY = "trailguard_ble_enabled:";

export async function saveToken(token) {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getToken() {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function clearToken() {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function saveSelectedDevice(deviceId) {
  if (deviceId) {
    await SecureStore.setItemAsync(DEVICE_KEY, deviceId);
  } else {
    await SecureStore.deleteItemAsync(DEVICE_KEY);
  }
}

export async function getSelectedDevice() {
  return SecureStore.getItemAsync(DEVICE_KEY);
}

export async function saveBlePeripheralId(deviceId, peripheralId) {
  await SecureStore.setItemAsync(
    `${BLE_PERIPHERAL_KEY}${deviceId}`,
    peripheralId,
  );
}

export async function getBlePeripheralId(deviceId) {
  return SecureStore.getItemAsync(`${BLE_PERIPHERAL_KEY}${deviceId}`);
}

export async function clearBlePeripheral(deviceId) {
  await SecureStore.deleteItemAsync(`${BLE_PERIPHERAL_KEY}${deviceId}`);
  await SecureStore.deleteItemAsync(`${BLE_ENABLED_KEY}${deviceId}`);
}

export async function setBleConnectionEnabled(deviceId, enabled) {
  const key = `${BLE_ENABLED_KEY}${deviceId}`;
  if (enabled) {
    await SecureStore.setItemAsync(key, "true");
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}

export async function getBleConnectionEnabled(deviceId) {
  return (
    (await SecureStore.getItemAsync(`${BLE_ENABLED_KEY}${deviceId}`)) === "true"
  );
}
