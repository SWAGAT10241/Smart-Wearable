import React from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { DeviceProvider } from "./src/context/DeviceContext";
import { BleProvider } from "./src/context/BleContext";
import { LiveDataProvider } from "./src/context/LiveDataContext";
import { registerBleForegroundService } from "./src/lib/ble/foregroundService";

import AppNavigator from "./src/navigation/AppNavigator";

registerBleForegroundService();

function AppContent() {
  const { tokenReady, isAuthenticated } = useAuth();

  return (
    <DeviceProvider
      authReady={tokenReady}
      isAuthenticated={isAuthenticated}
    >
      <BleProvider>
        <LiveDataProvider>
          <StatusBar style="auto" />
          <AppNavigator />
        </LiveDataProvider>
      </BleProvider>
    </DeviceProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </SafeAreaProvider>
  );
}