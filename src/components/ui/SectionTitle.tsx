import React from "react";
import { StyleSheet, Text } from "react-native";
import { colors, font, weight } from "styles/theme";
import { vs } from "react-native-size-matters";

/** Heading above a group of content. */
export default function SectionTitle({ children }: { children: string }) {
  return <Text style={styles.title}>{children}</Text>;
}

const styles = StyleSheet.create({
  title: { fontSize: font.title - 1, fontWeight: weight.heavy, color: colors.ink, marginBottom: vs(10) },
});
