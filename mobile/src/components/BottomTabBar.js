import React, { useEffect, useRef, useState } from "react";
import { Animated, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppTheme } from "../theme/theme";
import TabIcon from "./TabIcon";

const tabs = [
  {
    name: "Dashboard",
    label: "Home",
  },
  {
    name: "LiveMap",
    label: "Map",
  },
  {
    name: "History",
    label: "History",
  },
];

const IS_IOS = Platform.OS === "ios";

export default function BottomTabBar({ state, navigation }) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);
  const [barWidth, setBarWidth] = useState(0);
  const slideAnim = useRef(new Animated.Value(state.index || 0)).current;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: state.index,
      stiffness: 320,
      damping: 30,
      mass: 0.9,
      useNativeDriver: true,
    }).start();
  }, [slideAnim, state.index]);

  const innerWidth = Math.max(0, barWidth - 16);
  const tabWidth = innerWidth > 0 ? innerWidth / tabs.length : 0;

  const pillTranslateX = slideAnim.interpolate({
    inputRange: [0, tabs.length - 1],
    outputRange: [0, Math.max(0, tabWidth * (tabs.length - 1))],
  });

  // Rule 19: subtle translucent rim strictly on iOS; solid matte on Android
  const pillStyle = IS_IOS
    ? {
        backgroundColor: `${theme.primary}22`,
        borderColor: `${theme.primary}45`,
        borderWidth: 1,
      }
    : {
        backgroundColor: theme.primaryLight,
        borderWidth: 0,
      };

  return (
    <View
      onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
      style={[
        styles.container,
        {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
          paddingBottom: bottomPadding,
          height: 60 + bottomPadding,
        },
      ]}
    >
      <View style={styles.track}>
        {tabWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.slidingPill,
              pillStyle,
              {
                width: tabWidth,
                transform: [{ translateX: pillTranslateX }],
              },
            ]}
          />
        )}

        {tabs.map((tab, index) => {
          const focused = state.index === index;
          const color = focused ? theme.primary : theme.secondaryText;

          return (
            <TouchableOpacity
              key={tab.name}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={`${tab.label} tab`}
              style={styles.tab}
              activeOpacity={0.75}
              onPress={() => navigation.navigate(tab.name)}
            >
              <TabIcon
                name={tab.name}
                focused={focused}
                color={color}
                size={20}
              />

              <Text
                numberOfLines={1}
                style={[
                  styles.label,
                  {
                    color,
                    fontWeight: focused ? "700" : "500",
                  },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    paddingHorizontal: 8,
    paddingTop: 6,
  },

  track: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },

  slidingPill: {
    position: "absolute",
    top: 2,
    bottom: 2,
    left: 0,
    borderRadius: 14,
  },

  tab: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingHorizontal: 4,
    zIndex: 1,
  },

  label: {
    fontSize: 11,
    fontFamily: Platform.select({ ios: "System", android: "sans-serif" }),
  },
});
