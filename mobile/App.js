import React from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { DeviceProvider } from "./src/context/DeviceContext";
import { BleProvider } from "./src/context/BleContext";
import { LiveDataProvider } from "./src/context/LiveDataContext";
import { EdgeRiskProvider } from "./src/context/EdgeRiskContext";

import AppNavigator from "./src/navigation/AppNavigator";
import FallAlertModal from "./src/components/FallAlertModal";

registerBleForegroundService();

function AppContent() {
  const { tokenReady, isAuthenticated } = useAuth();

  return (
    <DeviceProvider
      authReady={tokenReady}
      isAuthenticated={isAuthenticated}
    >
      <LiveDataProvider>
        <EdgeRiskProvider>
          <StatusBar style="auto" />
          <AppNavigator />
          <FallAlertModal />
        </EdgeRiskProvider>
      </LiveDataProvider>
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