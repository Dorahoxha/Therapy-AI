import React, { ReactNode } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors, font, spacing, weight } from "styles/theme";
import { vs } from "react-native-size-matters";

type Props = {
  title: string;
  /** Shows the left button. "close" draws an X, "back" an arrow. */
  leftAction?: { type: "close" | "back"; onPress: () => void };
  /** Anything on the right (an icon button, text button). */
  right?: ReactNode;
};

/** Top bar with a centred title and an optional close / back button. */
export default function ScreenHeader({ title, leftAction, right }: Props) {
  return (
    <View style={styles.header}>
      <View style={styles.side}>
        {leftAction && (
          <TouchableOpacity
            onPress={leftAction.onPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={leftAction.type === "close" ? "Close" : "Back"}
          >
            <Text style={styles.icon}>{leftAction.type === "close" ? "✕" : "‹"}</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>

      <View style={[styles.side, styles.sideRight]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: vs(52),
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  side: { width: 76, alignItems: "flex-start" },
  sideRight: { alignItems: "flex-end" },
  title: { flex: 1, textAlign: "center", fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  icon: { fontSize: font.title + 2, fontWeight: weight.bold, color: colors.ink },
});
