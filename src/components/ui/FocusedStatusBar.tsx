import React from "react";
import { StatusBar, StatusBarStyle } from "expo-status-bar";
import { useIsFocused } from "@react-navigation/native";

/**
 * Status bar style that applies only while this screen is focused.
 * Needed because tab screens stay mounted: a plain <StatusBar> would keep its style on the other tabs.
 */
export default function FocusedStatusBar({ style }: { style: StatusBarStyle }) {
  return useIsFocused() ? <StatusBar style={style} /> : null;
}
