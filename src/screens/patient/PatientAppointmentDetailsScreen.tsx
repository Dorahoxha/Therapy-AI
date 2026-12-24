import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp, NativeStackScreenProps } from "@react-navigation/native-stack";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { STATUS } from "components/calendar/AppointmentCard";
import { Badge, Card, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import { isActive, usePatientAppointments } from "hooks/usePatientAppointments";
import { useOpenTherapistChat } from "hooks/useOpenTherapistChat";
import { PatientHomeStackParams } from "navigation/types/navigation";
import { colors, font, radius, spacing, weight } from "styles/theme";
import { localDateKey, timeLabel } from "utils/dates";

type Props = NativeStackScreenProps<PatientHomeStackParams, "PatientAppointmentDetails">;

const cap = (t: string) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

/** "In 3 days", "Tomorrow", "Today at 10:00" ... for a session that is still ahead. */
function countdown(start: Date): string {
  const days = Math.round(
    (new Date(localDateKey(start)).getTime() - new Date(localDateKey()).getTime()) / 86_400_000
  );
  if (days <= 0) return `Today at ${timeLabel(start)}`;
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

/** One session in detail. Read-only: the psychologist manages bookings, so changes go through the chat. */
export default function PatientAppointmentDetailsScreen({ route }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<PatientHomeStackParams>>();
  const { appointmentId } = route.params;
  const { loading, items } = usePatientAppointments();
  const { open: openChat, opening } = useOpenTherapistChat();

  const appointment = items.find((a) => a.id === appointmentId);
  const header = <ScreenHeader title="Session" leftAction={{ type: "back", onPress: () => navigation.goBack() }} />;

  if (loading) {
    return (
      <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
        {header}
        <LoadingView />
      </AppSaveView>
    );
  }

  if (!appointment) {
    return (
      <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
        {header}
        <EmptyState message="We couldn't find this session." actionLabel="Back" onAction={() => navigation.goBack()} />
      </AppSaveView>
    );
  }

  const { text, kind } = STATUS[appointment.status];
  const ahead = isActive(appointment) && appointment.startTime.getTime() >= Date.now();
  const dateText = appointment.startTime.toLocaleDateString([], {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const psychologist = appointment.psychologistName;

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      {header}
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card style={styles.hero}>
          <View style={styles.heroTop}>
            <Badge text={text} kind={kind} />
            {ahead && <Text style={styles.countdown}>{countdown(appointment.startTime)}</Text>}
          </View>
          <Text style={styles.time}>
            {timeLabel(appointment.startTime)}
            {appointment.endTime ? <Text style={styles.timeEnd}> – {timeLabel(appointment.endTime)}</Text> : null}
          </Text>
          <Text style={styles.date}>{dateText}</Text>
        </Card>

        <Card style={styles.details}>
          <Row icon="person-outline" label="With" value={psychologist ?? "Your psychologist"} />
          <View style={styles.divider} />
          <Row icon="chatbubble-ellipses-outline" label="Type" value={`${cap(appointment.type)} session`} />
        </Card>

        {appointment.status === "Scheduled" && ahead && (
          <Text style={styles.hint}>
            Need to reschedule or cancel? Send a message to {psychologist ?? "your psychologist"} and they will update
            the booking.
          </Text>
        )}
        {appointment.status === "Cancelled" && (
          <Text style={styles.hint}>This session was cancelled. You can message your psychologist to book another.</Text>
        )}
        {appointment.status === "NoShow" && (
          <Text style={styles.hint}>This session was marked as missed. You can message your psychologist to book another.</Text>
        )}

        <TouchableOpacity style={styles.button} onPress={openChat} disabled={opening} activeOpacity={0.85}>
          <Ionicons name="chatbubble-outline" size={s(18)} color="#fff" />
          <Text style={styles.buttonText}>Message {psychologist ?? "your psychologist"}</Text>
        </TouchableOpacity>
      </ScrollView>
    </AppSaveView>
  );
}

function Row({ icon, label, value }: { icon: React.ComponentProps<typeof Ionicons>["name"]; label: string; value: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={s(18)} color={colors.brand} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },
  hero: { padding: s(18), marginBottom: vs(12) },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  countdown: { fontSize: font.small, fontWeight: weight.bold, color: colors.brandAccent },
  time: { marginTop: vs(14), fontSize: s(34), fontWeight: weight.black, color: colors.brand },
  timeEnd: { fontSize: s(20), fontWeight: weight.heavy, color: colors.brandAccent },
  date: { marginTop: 2, fontSize: font.body, color: colors.inkSoft },
  details: { paddingVertical: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: vs(10) },
  rowIcon: {
    width: s(36),
    height: s(36),
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  rowLabel: { fontSize: font.caption, color: colors.muted },
  rowValue: { fontSize: font.body, fontWeight: weight.bold, color: colors.ink, marginTop: 1 },
  divider: { height: 1, backgroundColor: colors.border, marginLeft: s(48) },
  hint: { marginTop: vs(14), fontSize: font.small, lineHeight: s(19), color: colors.muted },
  button: {
    marginTop: vs(20),
    height: vs(50),
    borderRadius: radius.lg,
    backgroundColor: colors.brand,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  buttonText: { color: "#fff", fontSize: font.body, fontWeight: weight.bold },
});
