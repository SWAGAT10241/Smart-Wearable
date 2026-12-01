import React, { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "../components/AppHeader";
import AlertCard from "../components/AlertCard";
import SectionCard from "../components/SectionCard";

import { useLiveData } from "../context/LiveDataContext";
import { useHistoryShareRequests } from "../hooks/useHistoryShareRequests";
import { useAppTheme } from "../theme/theme";

export default function AlertsScreen({ navigation }) {
  const theme = useAppTheme();

  const { falls, refresh, loading, historyShareRequestVersion } = useLiveData();
  const {
    pendingRequests,
    loading: requestsLoading,
    respondingId,
    error: requestsError,
    loadPending,
    respond,
  } = useHistoryShareRequests();
  const [statusMessage, setStatusMessage] = useState(null);

  useEffect(() => {
    loadPending();
  }, [loadPending, historyShareRequestVersion]);

  const handleRefresh = useCallback(async () => {
    await Promise.all([refresh(), loadPending()]);
  }, [refresh, loadPending]);

  const handleRespond = async (request, decision) => {
    setStatusMessage(null);
    const updated = await respond(request, decision);
    if (updated) {
      setStatusMessage(
        decision === "approve"
          ? "Approved and shared bounded telemetry window."
          : "Declined telemetry history request.",
      );
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <AppHeader
        title="Safety Alerts"
        subtitle="Active incidents & consent requests"
        showBack={true}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={loading || requestsLoading}
            onRefresh={handleRefresh}
          />
        }
      >
        <SectionCard
          title="Telemetry Share Requests"
          right={
            pendingRequests.length > 0 ? (
              <Text style={[styles.badgeText, { color: theme.primary }]}>
                {pendingRequests.length} Pending
              </Text>
            ) : null
          }
        >
          {statusMessage && (
            <Text style={[styles.feedbackText, { color: theme.success }]}>
              {statusMessage}
            </Text>
          )}
          {requestsError && (
            <Text style={[styles.feedbackText, { color: theme.danger }]}>
              {requestsError}
            </Text>
          )}

          {requestsLoading && pendingRequests.length === 0 ? (
            <ActivityIndicator color={theme.primary} size="small" />
          ) : pendingRequests.length === 0 ? (
            <Text style={[styles.emptyInline, { color: theme.secondaryText }]}>
              No pending history share requests. Your 7-day buffer stays local.
            </Text>
          ) : (
            pendingRequests.map((reqItem) => {
              const isBusy = respondingId === reqItem.requestId;
              return (
                <View
                  key={reqItem.requestId}
                  style={[
                    styles.requestCard,
                    {
                      borderColor: theme.border,
                      backgroundColor: theme.background,
                    },
                  ]}
                >
                  <Text style={[styles.requestReason, { color: theme.text }]}>
                    {reqItem.reason || "Multi-day telemetry review"}
                  </Text>
                  <Text
                    style={[
                      styles.requestMeta,
                      { color: theme.secondaryText },
                    ]}
                  >
                    Role: {reqItem.requestedByRole || "responder"} · Device:{" "}
                    {reqItem.deviceId}
                  </Text>
                  <Text
                    style={[
                      styles.requestMeta,
                      { color: theme.secondaryText },
                    ]}
                  >
                    Window:{" "}
                    {new Date(reqItem.windowStart).toLocaleString()} –{" "}
                    {new Date(reqItem.windowEnd).toLocaleString()}
                  </Text>

                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      disabled={isBusy}
                      onPress={() => handleRespond(reqItem, "approve")}
                      style={[
                        styles.actionBtn,
                        {
                          backgroundColor: theme.primary,
                          opacity: isBusy ? 0.6 : 1,
                        },
                      ]}
                    >
                      <Text style={styles.approveText}>
                        {isBusy ? "Sending..." : "Approve & Share"}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      disabled={isBusy}
                      onPress={() => handleRespond(reqItem, "reject")}
                      style={[
                        styles.actionBtn,
                        styles.declineBtn,
                        {
                          borderColor: theme.danger,
                          opacity: isBusy ? 0.6 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.declineText, { color: theme.danger }]}
                      >
                        Decline
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </SectionCard>

        {falls?.length === 0 ? (
          <Text style={[styles.empty, { color: theme.secondaryText }]}>
            No alerts recorded.
          </Text>
        ) : (
          falls.map((fall, index) => (
            <AlertCard key={fall._id || fall.id || index} alert={fall} />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },

  container: {
    padding: 16,
    paddingBottom: 30,
  },

  badgeText: {
    fontSize: 12,
    fontWeight: "700",
  },

  feedbackText: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
  },

  emptyInline: {
    fontSize: 13,
    lineHeight: 18,
  },

  requestCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },

  requestReason: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 4,
  },

  requestMeta: {
    fontSize: 12,
    marginBottom: 2,
  },

  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },

  actionBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  declineBtn: {
    borderWidth: 1,
    backgroundColor: "transparent",
  },

  approveText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },

  declineText: {
    fontSize: 13,
    fontWeight: "700",
  },

  empty: {
    textAlign: "center",
    marginTop: 32,
    fontSize: 14,
  },
});
