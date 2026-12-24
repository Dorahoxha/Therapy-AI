import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, radius, font, weight } from "styles/theme";
import { s, vs } from "react-native-size-matters";

export type BadgeKind = "good" | "warn" | "bad" | "info" | "neutral";

const PALETTE: Record<BadgeKind, { bg: string; fg: string }> = {
  good: { bg: colors.successSoft, fg: colors.success },
  warn: { bg: colors.warningSoft, fg: colors.warning },
  bad: { bg: colors.dangerSoft, fg: colors.danger },
  info: { bg: colors.primarySoft, fg: colors.primary },
  neutral: { bg: colors.surfaceSunken, fg: colors.inkSoft },
};

type Props = { text: string; kind?: BadgeKind };

/** Small status label (Published / Draft / Completed ...). */
export default function Badge({ text, kind = "neutral" }: Props) {
  const { bg, fg } = PALETTE[kind];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.text, { color: fg }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: s(10), paddingVertical: vs(6), borderRadius: radius.pill },
  text: { fontSize: font.caption - 1, fontWeight: weight.black },
});
