import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { s, vs } from "react-native-size-matters";
import { Badge, BadgeKind, Card } from "components/ui";
import { colors, font, spacing, weight } from "styles/theme";
import { timeLabel } from "utils/dates";
import type { PatientAppointment } from "hooks/usePatientAppointments";

export const STATUS: Record<PatientAppointment["status"], { text: string; kind: BadgeKind }> = {
  Scheduled: { text: "Scheduled", kind: "info" },
  InProgress: { text: "In progress", kind: "info" },
  Completed: { text: "Completed", kind: "good" },
  Cancelled: { text: "Cancelled", kind: "bad" },
  NoShow: { text: "Missed", kind: "warn" },
};

const cap = (t: string) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

/** One session: time on the left, what / with whom in the middle, status on the right. */
export default function AppointmentCard({ appointment, onPress }: { appointment: PatientAppointment; onPress?: () => void }) {
  const { text, kind } = STATUS[appointment.status];
  const dimmed = appointment.status === "Cancelled";

  return (
    <Card style={[styles.card, dimmed && styles.dimmed]} onPress={onPress}>
      <View style={styles.timeCol}>
        <Text style={styles.time}>{timeLabel(appointment.startTime)}</Text>
      </View>
      <View style={styles.mid}>
        <Text style={styles.title}>{cap(appointment.type)} session</Text>
        {appointment.psychologistName ? <Text style={styles.sub}>with {appointment.psychologistName}</Text> : null}
      </View>
      <Badge text={text} kind={kind} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", marginBottom: vs(10), padding: s(14) },
  dimmed: { opacity: 0.6 },
  timeCol: { width: s(64) },
  time: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  mid: { flex: 1, paddingRight: spacing.sm },
  title: { fontSize: font.body, fontWeight: weight.bold, color: colors.ink },
  sub: { marginTop: 2, fontSize: font.small, color: colors.muted },
});
