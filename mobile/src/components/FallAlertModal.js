import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from "react-native";
import * as Speech from "expo-speech";
import { useEdgeRisk } from "../context/EdgeRiskContext";
import { useAppTheme } from "../theme/theme";
import { WarningIcon } from "./Icons";
import HoldToConfirmButton from "./HoldToConfirmButton";

const COUNTDOWN_SECONDS = 30;

export default function FallAlertModal() {
  const theme = useAppTheme();
  const { activeFall, dismissFall, dispatchEmergency } = useEdgeRisk();
  const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_SECONDS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const submittingRef = useRef(false);

  const sendEmergency = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setError(null);
    try {
      const result = await dispatchEmergency();
      if (result?.dossierError) {
        Alert.alert(
          "Emergency alert sent",
          `The emergency session was created, but its encrypted telemetry dossier was not attached: ${result.dossierError}`,
        );
      }
    } catch (sendError) {
      setError(sendError.message);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [dispatchEmergency]);

  useEffect(() => {
    if (!activeFall) {
      setSecondsLeft(COUNTDOWN_SECONDS);
      setError(null);
      submittingRef.current = false;
      return undefined;
    }

    setSecondsLeft(COUNTDOWN_SECONDS);
    setError(null);
    try {
      Vibration.vibrate([0, 500, 700], true);
      Speech.speak(
        "Fall detected. Emergency services will be alerted in thirty seconds. Tap I'm okay if this is a false alarm.",
      );
    } catch (alertError) {
      console.error("Could not start fall alert haptics or speech:", alertError);
    }

    const startedAt = Date.now();
    let lastSpokenSecond = COUNTDOWN_SECONDS;
    const interval = setInterval(() => {
      const remaining = Math.max(
        0,
        COUNTDOWN_SECONDS - Math.floor((Date.now() - startedAt) / 1000),
      );
      setSecondsLeft(remaining);

      if (
        remaining > 0 &&
        remaining <= 10 &&
        remaining !== lastSpokenSecond &&
        (remaining === 10 || remaining === 5 || remaining === 1)
      ) {
        lastSpokenSecond = remaining;
        Speech.speak(`Emergency alert in ${remaining} seconds.`);
      }

      if (remaining === 0) {
        clearInterval(interval);
        sendEmergency();
      }
    }, 250);

    return () => {
      clearInterval(interval);
      Vibration.cancel();
      Speech.stop();
    };
  }, [activeFall, sendEmergency]);

  if (!activeFall) return null;

  const dismissFalseAlarm = () => {
    Vibration.cancel();
    Speech.stop();
    dismissFall();
  };

  return (
    <Modal
      transparent
      visible
      animationType="fade"
      onRequestClose={() => {}}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.card,
              borderColor: theme.danger,
            },
          ]}
        >
          <View
            style={[
              styles.badge,
              {
                backgroundColor: "rgba(220, 38, 38, 0.15)",
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
              },
            ]}
          >
            <WarningIcon size={14} color={theme.danger} />
            <Text style={[styles.badgeText, { color: theme.danger }]}>
              FALL DETECTED
            </Text>
          </View>

          <Text style={[styles.title, { color: theme.text }]}>
            Are you okay?
          </Text>

          <Text style={[styles.body, { color: theme.secondaryText }]}>
            Impact: {activeFall.impactMagnitude.toFixed(1)}g. Posture changed by{" "}
            {activeFall.postureAngle}°.
          </Text>

          <View
            style={[
              styles.countdownBox,
              {
                backgroundColor: theme.background,
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={[styles.countdownLabel, { color: theme.secondaryText }]}>
              Emergency SOS will send automatically in:
            </Text>
            <Text
              style={[
                styles.countdownTimer,
                {
                  color: secondsLeft <= 10 ? theme.danger : theme.warning,
                },
              ]}
            >
              {secondsLeft}s
            </Text>
            <View
              style={[
                styles.progressBar,
                {
                  width: `${(secondsLeft / COUNTDOWN_SECONDS) * 100}%`,
                  backgroundColor:
                    secondsLeft <= 10 ? theme.danger : theme.warning,
                },
              ]}
            />
          </View>

          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error} You can retry SOS or dismiss this alert if you are safe.
            </Text>
          ) : null}

          <View style={styles.actions}>
            <HoldToConfirmButton
              label="Hold · I'm OK"
              holdingLabel="Keep holding..."
              holdMs={1000}
              disabled={isSubmitting}
              backgroundColor={theme.primary}
              accessibilityLabel="I'm OK. Hold 1 second to cancel fall alert."
              onConfirm={dismissFalseAlarm}
              style={styles.okButtonSlot}
            />

            <TouchableOpacity
              accessibilityRole="button"
              disabled={isSubmitting}
              style={[
                styles.alertButton,
                { backgroundColor: theme.danger, opacity: isSubmitting ? 0.6 : 1 },
              ]}
              onPress={sendEmergency}
            >
              <Text numberOfLines={1} adjustsFontSizeToFit style={styles.alertText}>
                {isSubmitting ? "Sending..." : "SOS Now"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    borderWidth: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 10,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 12,
  },
  badgeText: {
    fontWeight: "800",
    fontSize: 11,
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    marginBottom: 8,
    textAlign: "center",
  },
  body: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
    marginBottom: 16,
  },
  countdownBox: {
    width: "100%",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    marginBottom: 20,
    overflow: "hidden",
    position: "relative",
  },
  countdownLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
  },
  countdownTimer: {
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  progressBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    height: 3,
  },
  error: {
    color: "#b91c1c",
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
    marginBottom: 14,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  okButtonSlot: {
    flex: 1.25,
    minWidth: 0,
  },
  alertButton: {
    flex: 0.9,
    minWidth: 0,
    minHeight: 52,
    paddingHorizontal: 12,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  alertText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 14,
    textAlign: "center",
  },
});
