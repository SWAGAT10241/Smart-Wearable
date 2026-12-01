const { withAndroidManifest } = require("expo/config-plugins");

const REQUIRED_PERMISSIONS = [
  "android.permission.FOREGROUND_SERVICE",
  "android.permission.FOREGROUND_SERVICE_CONNECTED_DEVICE",
  "android.permission.POST_NOTIFICATIONS",
];
const SERVICE_NAME = "app.notifee.core.ForegroundService";

module.exports = function withBleForegroundService(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;
    const permissions = manifest["uses-permission"] || [];

    for (const permission of REQUIRED_PERMISSIONS) {
      if (!permissions.some((entry) => entry.$?.["android:name"] === permission)) {
        permissions.push({ $: { "android:name": permission } });
      }
    }
    manifest["uses-permission"] = permissions;

    const application = manifest.application?.[0];
    if (!application) {
      throw new Error("Android manifest has no application element.");
    }

    const services = application.service || [];
    let service = services.find(
      (entry) => entry.$?.["android:name"] === SERVICE_NAME,
    );
    if (!service) {
      service = {
        $: {
          "android:name": SERVICE_NAME,
          "android:exported": "false",
        },
      };
      services.push(service);
    }
    service.$["android:foregroundServiceType"] = "connectedDevice";
    application.service = services;

    return modConfig;
  });
};
