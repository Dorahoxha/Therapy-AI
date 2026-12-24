import React from "react";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { s, vs } from "react-native-size-matters";
import { colors, font, weight } from "styles/theme";

/** Always-visible shortcut to the Crisis Help screen. White pill so it reads on the teal header. */
export default function CrisisPill({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity
      style={styles.pill}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel="Crisis help"
    >
      <Ionicons name="heart" size={12} color={colors.dangerStrong} />
      <Text style={styles.text}>Crisis Help</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.surface,
    height: 34,
    borderRadius: 17,
    paddingHorizontal: s(10),
  },
  text: { fontSize: font.caption, fontWeight: weight.bold, color: colors.dangerStrong },
});
