import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { s, vs } from "react-native-size-matters";
import { colors, font, gradients, radius, weight } from "styles/theme";

type Props = {
  /** Small translucent label at the top, e.g. "~1 min" */
  chip?: string;
  title: string;
  subtitle?: string;
  /** Pill button label. Leave out for a card that is not tappable. */
  actionLabel?: string;
  onPress?: () => void;
  gradient?: readonly [string, string];
};

/** Big gradient card for the one thing the patient should do next. */
export default function HeroCard({ chip, title, subtitle, actionLabel, onPress, gradient = gradients.calm }: Props) {
  const body = (
    <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
      <View pointerEvents="none" style={[styles.shape, styles.circleA]} />
      <View pointerEvents="none" style={[styles.shape, styles.circleB]} />

      {chip ? (
        <View style={styles.chip}>
          <Text style={styles.chipText}>{chip}</Text>
        </View>
      ) : null}

      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

      {actionLabel ? (
        <View style={styles.action}>
          <Text style={styles.actionText}>{actionLabel}</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.surface} />
        </View>
      ) : null}
    </LinearGradient>
  );

  if (!onPress) return <View style={styles.wrap}>{body}</View>;
  return (
    <TouchableOpacity style={styles.wrap} activeOpacity={0.9} onPress={onPress}>
      {body}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: radius.lg + 8,
    marginBottom: vs(12),
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  card: { borderRadius: radius.lg + 8, padding: s(14), overflow: "hidden" },
  shape: { position: "absolute", backgroundColor: "rgba(255,255,255,0.10)" },
  circleA: { width: s(110), height: s(110), borderRadius: s(55), right: -s(30), top: -s(30) },
  circleB: { width: s(80), height: s(80), borderRadius: s(40), right: s(24), bottom: -s(40), backgroundColor: "rgba(255,255,255,0.08)" },
  chip: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.22)",
    borderRadius: 999,
    paddingHorizontal: s(8),
    paddingVertical: vs(2),
    marginBottom: vs(6),
  },
  chipText: { color: colors.surface, fontSize: font.caption, fontWeight: weight.bold },
  title: { color: colors.surface, fontSize: s(16), fontWeight: weight.heavy, maxWidth: "85%" },
  subtitle: { color: "rgba(255,255,255,0.9)", fontSize: font.small, marginTop: vs(2), maxWidth: "85%" },
  action: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    gap: 4,
    marginTop: vs(8),
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.8)",
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 999,
    paddingHorizontal: s(12),
    paddingVertical: vs(5),
  },
  actionText: { color: colors.surface, fontWeight: weight.bold, fontSize: font.small },
});
