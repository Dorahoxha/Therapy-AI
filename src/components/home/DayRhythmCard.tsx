import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { s, vs } from "react-native-size-matters";
import { Card } from "components/ui";
import { faceFor, isEvening } from "constants/dayPlan";
import { colors, font, radius, spacing, weight } from "styles/theme";

type Props = {
  loaded: boolean;
  error: boolean;
  intention: string | null;
  done: number;
  total: number;
  eveningRating: number | null;
  onPress: () => void;
};

/**
 * Morning: invite to plan the day (or show today's intention and progress).
 * Evening: ask "How did today go?" until it is answered.
 */
export default function DayRhythmCard({ loaded, error, intention, done, total, eveningRating, onPress }: Props) {
  if (!loaded || error) return null;

  const evening = isEvening();
  const planned = !!intention?.trim() || total > 0;

  let icon: React.ComponentProps<typeof Ionicons>["name"];
  let title: string;
  let text: string;

  if (evening && eveningRating) {
    const face = faceFor(eveningRating);
    icon = "moon";
    title = `Today felt ${face?.label.toLowerCase() ?? "okay"} ${face?.emoji ?? ""}`;
    text = "Thanks for reflecting. Rest well.";
  } else if (evening) {
    icon = "moon-outline";
    title = "How did today go?";
    text = planned ? `You finished ${done} of ${total} steps. Take 30 seconds to reflect.` : "Take 30 seconds to reflect on your day.";
  } else if (planned) {
    icon = "sunny";
    title = intention?.trim() ? `“${intention.trim()}”` : "Today's plan";
    text = total > 0 ? `${done} of ${total} small steps done` : "Add a few small steps";
  } else {
    icon = "sunny-outline";
    title = "Plan your day";
    text = "Set one intention for today. It takes a minute.";
  }

  return (
    <Card style={styles.card} onPress={onPress}>
      <View style={[styles.icon, evening && styles.iconEvening]}>
        <Ionicons name={icon} size={s(22)} color={evening ? "#4B4FA8" : "#C27A00"} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        <Text style={styles.text}>{text}</Text>
        {!evening && total > 0 && (
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round((done / total) * 100)}%` }]} />
          </View>
        )}
      </View>
      <Ionicons name="chevron-forward" size={s(18)} color={colors.subtle} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: vs(14), padding: s(14) },
  icon: { width: s(44), height: s(44), borderRadius: s(14), backgroundColor: "#FFF4DC", alignItems: "center", justifyContent: "center" },
  iconEvening: { backgroundColor: "#ECECFA" },
  title: { fontSize: font.body + 1, fontWeight: weight.heavy, color: colors.ink },
  text: { marginTop: 2, fontSize: font.small, color: colors.muted },
  track: { marginTop: 6, height: vs(5), borderRadius: radius.pill, backgroundColor: colors.surfaceSunken, overflow: "hidden" },
  fill: { height: "100%", borderRadius: radius.pill, backgroundColor: colors.brandAccent },
});
