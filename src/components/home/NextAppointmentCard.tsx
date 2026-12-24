import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { s, vs } from "react-native-size-matters";
import { Card } from "components/ui";
import { colors, font, spacing, weight } from "styles/theme";
import type { NextAppointmentState } from "hooks/useNextAppointment";

type Props = { state: NextAppointmentState; onPress: () => void };

function dayLabel(d: Date) {
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (same(d, today)) return "Today";
  if (same(d, tomorrow)) return "Tomorrow";
  return d.toLocaleDateString([], { weekday: "long", day: "numeric", month: "short" });
}

/** The patient's next session, or a gentle prompt when nothing is booked. */
export default function NextAppointmentCard({ state, onPress }: Props) {
  if (state.kind === "loading" || state.kind === "error") return null;

  let title = "No session booked";
  let sub = "Open your calendar to see or book sessions";
  if (state.kind === "some") {
    const { startTime, type, psychologistName } = state.appointment;
    title = `${dayLabel(startTime)} · ${startTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    sub = `${type.charAt(0).toUpperCase()}${type.slice(1)} session${psychologistName ? ` · ${psychologistName}` : ""}`;
  }

  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.icon}>
        <Ionicons name="calendar" size={22} color={colors.brand} />
      </View>
      <View style={styles.text}>
        <Text style={styles.label}>NEXT SESSION</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.sub}>{sub}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.muted} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", marginBottom: vs(20), borderRadius: s(20) },
  icon: {
    width: s(44),
    height: s(44),
    borderRadius: s(14),
    backgroundColor: colors.brandSoft,
    justifyContent: "center",
    alignItems: "center",
    marginRight: spacing.md,
  },
  text: { flex: 1 },
  label: { fontSize: s(10), fontWeight: weight.heavy, color: colors.muted, letterSpacing: 0.8 },
  title: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink, marginTop: 2 },
  sub: { fontSize: font.small, color: colors.muted, marginTop: 2 },
});
