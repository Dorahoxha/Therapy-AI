import React, { ReactNode } from "react";
import { StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from "react-native";
import { colors, radius, spacing } from "styles/theme";

type Props = {
  children: ReactNode;
  /** "outlined" = white with border (default), "filled" = soft grey block */
  variant?: "outlined" | "filled";
  onPress?: () => void;
  onLongPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Standard content block. Pass onPress to make it tappable. */
export default function Card({ children, variant = "outlined", onPress, onLongPress, style }: Props) {
  const base = [styles.card, variant === "filled" ? styles.filled : styles.outlined, style];
  if (onPress) {
    return (
      <TouchableOpacity style={base} onPress={onPress} onLongPress={onLongPress} activeOpacity={0.85}>
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={base}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: spacing.lg },
  outlined: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  filled: { backgroundColor: colors.surfaceMuted },
});
