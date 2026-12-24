import React from "react";
import { Ionicons } from "@expo/vector-icons";
import type { BottomTabNavigationOptions } from "@react-navigation/bottom-tabs";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, weight } from "styles/theme";

// The bar itself, without the phone's own bottom area (Android navigation buttons / iPhone home indicator).
// iOS tab bars are conventionally shorter, and the home-indicator inset is large (34), so keep it tight there.
const BAR_HEIGHT = Platform.OS === "ios" ? 50 : 60;

/**
 * One look for the bottom bar of every role: white, thin top line, brand colour when selected.
 * Reads the bottom inset so the labels are never clipped or covered by Android's 3-button / gesture area.
 */
export function useTabScreenOptions(): BottomTabNavigationOptions {
  const insets = useSafeAreaInsets();
  return {
    headerShown: false,
    // The bar stays where it is hidden behind the keyboard instead of riding up on top of it.
    tabBarHideOnKeyboard: true,
    tabBarActiveTintColor: colors.brand,
    tabBarInactiveTintColor: colors.subtle,
    tabBarLabelStyle: { fontSize: 11, fontWeight: weight.semibold },
    tabBarStyle: {
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      elevation: 0,
      shadowOpacity: 0,
      height: BAR_HEIGHT + insets.bottom,
      paddingTop: 6,
      paddingBottom: Platform.OS === "ios" ? insets.bottom : insets.bottom + 4,
    },
  };
}

type IconName = React.ComponentProps<typeof Ionicons>["name"];

/** Filled icon when the tab is selected, outline when it is not. */
export const tabIcon =
  (filled: IconName, outline: IconName) =>
  ({ focused, color, size }: { focused: boolean; color: string; size: number }) =>
    <Ionicons name={focused ? filled : outline} size={size} color={color} />;
