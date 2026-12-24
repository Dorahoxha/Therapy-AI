import React, { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import AppointmentCard from "components/calendar/AppointmentCard";
import MonthCalendar from "components/calendar/MonthCalendar";
import { Card, EmptyState, LoadingView, ScreenHeader, SectionTitle } from "components/ui";
import { isActive, usePatientAppointments } from "hooks/usePatientAppointments";
import { useOpenTherapistChat } from "hooks/useOpenTherapistChat";
import { PatientHomeStackParams } from "navigation/types/navigation";
import { friendlyDay } from "utils/dates";
import { colors, font, spacing, weight } from "styles/theme";

type Nav = NativeStackNavigationProp<PatientHomeStackParams>;
const UPCOMING_LIMIT = 5;

/** The patient's calendar: their own sessions only, by month, with the selected day's sessions below. */
export default function PatientCalendarScreen() {
  const navigation = useNavigation<Nav>();
  const { loading, error, items, refreshing, refresh, reload } = usePatientAppointments();
  const therapist = useOpenTherapistChat();
  const [selected, setSelected] = useState<string | null>(null);

  // day -> has something still ahead (dot colour)
  const days = useMemo(() => {
    const map: Record<string, boolean> = {};
    items.forEach((a) => {
      map[a.dateKey] = map[a.dateKey] || (isActive(a) && a.startTime.getTime() >= Date.now());
    });
    return map;
  }, [items]);

  const upcoming = useMemo(
    () => items.filter((a) => isActive(a) && a.startTime.getTime() >= Date.now()).slice(0, UPCOMING_LIMIT),
    [items]
  );
  const forDay = useMemo(() => (selected ? items.filter((a) => a.dateKey === selected) : []), [items, selected]);

  const shown = selected ? forDay : upcoming;
  const heading = selected ? friendlyDay(selected) : "Upcoming sessions";

  const toggle = (key: string) => setSelected((cur) => (cur === key ? null : key));

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader
        title="Calendar"
        leftAction={{ type: "back", onPress: () => navigation.goBack() }}
        right={
          <TouchableOpacity onPress={() => navigation.navigate("AppointmentList")} hitSlop={10}>
            <Text style={styles.listLink}>List</Text>
          </TouchableOpacity>
        }
      />

      {loading ? (
        <LoadingView message="Loading your sessions…" />
      ) : error && items.length === 0 ? (
        <EmptyState message="We couldn't load your sessions." actionLabel="Retry" onAction={reload} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        >
          <MonthCalendar days={days} selected={selected} onSelect={toggle} />

          <View style={styles.sectionHead}>
            <SectionTitle>{heading}</SectionTitle>
            {selected ? (
              <TouchableOpacity onPress={() => setSelected(null)} hitSlop={8}>
                <Text style={styles.clear}>Show upcoming</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {shown.length > 0 ? (
            shown.map((a) => <AppointmentCard
                key={a.id}
                appointment={a}
                onPress={() => navigation.navigate("PatientAppointmentDetails", { appointmentId: a.id })}
              />)
          ) : (
            <Card style={styles.empty}>
              <Text style={styles.emptyTitle}>{selected ? "No session on this day" : "No upcoming sessions"}</Text>
              <Text style={styles.emptyBody}>
                {selected
                  ? "Pick another day, or tap the day again to see what's coming up."
                  : "Your psychologist will schedule your next session. You can message them any time."}
              </Text>
            </Card>
          )}

          <TouchableOpacity style={styles.changeRow} onPress={therapist.open} activeOpacity={0.8}>
            <Text style={styles.changeText}>Need to change a session? </Text>
            <Text style={styles.changeLink}>Message your psychologist</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },
  listLink: { fontSize: font.body, fontWeight: weight.bold, color: colors.brandAccent },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: vs(18) },
  clear: { fontSize: font.small, fontWeight: weight.bold, color: colors.brandAccent, marginBottom: vs(10) },
  empty: { alignItems: "center", paddingVertical: vs(19) },
  emptyTitle: { fontSize: s(15.5), fontWeight: weight.heavy, color: colors.ink },
  emptyBody: { marginTop: 5, fontSize: s(13.5), color: colors.muted, textAlign: "center" },
  changeRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", marginTop: vs(18) },
  changeText: { fontSize: font.small, color: colors.muted },
  changeLink: { fontSize: font.small, fontWeight: weight.bold, color: colors.brandAccent },
});
