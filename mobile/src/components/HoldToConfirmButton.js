import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";

const DEFAULT_HOLD_MS = 1000;

/**
 * Cross-platform Hold-to-Confirm button (React Native core Animated, zero extra deps).
 * Uses GPU-native `scaleX` progress fill inside an overflow-hidden shell and drains
 * smoothly on early release so accidental pocket/panic taps cannot cancel an alert.
 */
export default function HoldToConfirmButton({
  label,
  holdingLabel,
  onConfirm,
  holdMs = DEFAULT_HOLD_MS,
  disabled = false,
  backgroundColor,
  fillColor = "rgba(255, 255, 255, 0.28)",
  textColor = "#FFFFFF",
  style,
  textStyle,
  accessibilityLabel,
}) {
  const [holding, setHolding] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;
  const animRef = useRef(null);
  const widthRef = useRef(0);
  const [trackWidth, setTrackWidth] = useState(0);

  const stopAnimation = useCallback(() => {
    if (animRef.current) {
      animRef.current.stop();
      animRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopAnimation();
  }, [stopAnimation]);

  const handlePressIn = useCallback(() => {
    if (disabled) return;
    stopAnimation();
    setHolding(true);

    Animated.timing(pressScale, {
      toValue: 0.985,
      duration: 100,
      useNativeDriver: true,
    }).start();

    animRef.current = Animated.timing(progress, {
      toValue: 1,
      duration: holdMs,
      easing: Easing.linear,
      useNativeDriver: true,
    });

    animRef.current.start(({ finished }) => {
      if (finished) {
        animRef.current = null;
        setHolding(false);
        progress.setValue(0);
        Animated.timing(pressScale, {
          toValue: 1,
          duration: 120,
          useNativeDriver: true,
        }).start();
        if (typeof onConfirm === "function") onConfirm();
      }
    });
  }, [disabled, holdMs, onConfirm, pressScale, progress, stopAnimation]);

  const handlePressOut = useCallback(() => {
    stopAnimation();
    setHolding(false);
    Animated.parallel([
      Animated.timing(progress, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(pressScale, {
        toValue: 1,
        duration: 140,
        useNativeDriver: true,
      }),
    ]).start();
  }, [pressScale, progress, stopAnimation]);

  // Translate a full-width overlay from -width -> 0 for crisp un-distorted native fill
  const fillTranslateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-(trackWidth || 200), 0],
  });

  return (
    <Animated.View style={[styles.outer, { transform: [{ scale: pressScale }] }, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || `${label}. Hold 1 second to confirm.`}
        disabled={disabled}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w !== widthRef.current) {
            widthRef.current = w;
            setTrackWidth(w);
          }
        }}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.button,
          {
            backgroundColor,
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        <View style={styles.clipLayer} pointerEvents="none">
          <Animated.View
            style={[
              styles.fillBar,
              {
                backgroundColor: fillColor,
                transform: [{ translateX: fillTranslateX }],
              },
            ]}
          />
        </View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[styles.label, { color: textColor }, textStyle]}
        >
          {holding && holdingLabel ? holdingLabel : label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
  },
  button: {
    minHeight: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    overflow: "hidden",
    position: "relative",
  },
  clipLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
  },
  fillBar: {
    ...StyleSheet.absoluteFillObject,
  },
  label: {
    fontWeight: "700",
    fontSize: 14,
    textAlign: "center",
  },
});
