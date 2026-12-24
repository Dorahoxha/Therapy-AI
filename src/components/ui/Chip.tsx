import React from "react";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { colors, radius, spacing, font, weight } from "styles/theme";
import { vs } from "react-native-size-matters";

type Props = {
  label: string;
  active?: boolean;
  onPress?: () => void;
};

/** Pill used for filters and choices. Dark when active. */
export default function Chip({ label, active = false, onPress }: Props) {
  return (
    <TouchableOpacity
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text style={[styles.text, active && styles.textActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: vs(8),
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSunken,
  },
  chipActive: { backgroundColor: colors.ink },
  text: { fontSize: font.caption, color: colors.ink, fontWeight: weight.heavy },
  textActive: { color: colors.surface },
});
