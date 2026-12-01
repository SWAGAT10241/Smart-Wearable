import { Platform } from "react-native";
import notifee, {
  AndroidImportance,
  AuthorizationStatus,
} from "@notifee/react-native";

const CHANNEL_ID = "wearable-connection";
const NOTIFICATION_ID = "wearable-connection";

let registered = false;
let running = false;

export class BleBackgroundPermissionError extends Error {
  constructor() {
    super(
      "Notification permission is required to keep the wearable connected in the background.",
    );
    this.name = "BleBackgroundPermissionError";
  }
}

export function registerBleForegroundService() {
  if (Platform.OS !== "android" || registered) {
    return;
  }
  registered = true;
  notifee.registerForegroundService(() => new Promise(() => {}));
}

export async function startBleForegroundService() {
  if (Platform.OS !== "android" || running) {
    return;
  }

  const permission = await notifee.requestPermission();
  if (permission.authorizationStatus === AuthorizationStatus.DENIED) {
    throw new BleBackgroundPermissionError();
  }

  await notifee.createChannel({
    id: CHANNEL_ID,
    name: "Wearable connection",
    importance: AndroidImportance.LOW,
  });
  await notifee.displayNotification({
    id: NOTIFICATION_ID,
    title: "TrailGuard wearable",
    body: "Bluetooth connection is active or reconnecting.",
    android: {
      channelId: CHANNEL_ID,
      asForegroundService: true,
      ongoing: true,
      pressAction: { id: "default" },
    },
  });
  running = true;
}

export async function stopBleForegroundService() {
  if (Platform.OS !== "android" || !running) {
    return;
  }
  await notifee.stopForegroundService();
  running = false;
}
