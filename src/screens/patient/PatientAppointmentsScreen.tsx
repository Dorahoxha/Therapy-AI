import React, { useMemo, useState } from "react";
import { RefreshControl, SectionList, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { PatientHomeStackParams } from "navigation/types/navigation";
import { vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import AppointmentCard from "components/calendar/AppointmentCard";
import { Chip, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import { isActive, usePatientAppointments } from "hooks/usePatientAppointments";
import { friendlyDay } from "utils/dates";
import { colors, font, spacing, weight } from "styles/theme";

type Tab = "upcoming" | "past";

/** All of the patient's sessions, split into what is ahead and what already happened. */
export default function PatientAppointmentsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<PatientHomeStackParams>>();
  const { loading, error, items, refreshing, refresh, reload } = usePatientAppointments();
  const [tab, setTab] = useState<Tab>("upcoming");

  const sections = useMemo(() => {
    const now = Date.now();
    const wanted = items.filter((a) => {
      const ahead = isActive(a) && a.startTime.getTime() >= now;
      return tab === "upcoming" ? ahead : !ahead;
    });
    // upcoming: soonest first; past: most recent first
    const ordered = tab === "upcoming" ? wanted : [...wanted].reverse();

    const byDay = new Map<string, typeof ordered>();
    ordered.forEach((a) => byDay.set(a.dateKey, [...(byDay.get(a.dateKey) ?? []), a]));
    return [...byDay.entries()].map(([key, data]) => ({ key, title: friendlyDay(key), data }));
  }, [items, tab]);

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader title="My sessions" leftAction={{ type: "back", onPress: () => navigation.goBack() }} />

      <View style={styles.tabs}>
        <Chip label="Upcoming" active={tab === "upcoming"} onPress={() => setTab("upcoming")} />
        <Chip label="Past" active={tab === "past"} onPress={() => setTab("past")} />
      </View>

      {loading ? (
        <LoadingView />
      ) : error && items.length === 0 ? (
        <EmptyState message="We couldn't load your sessions." actionLabel="Retry" onAction={reload} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(a) => String(a.id)}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
          renderSectionHeader={({ section }) => <Text style={styles.day}>{section.title}</Text>}
          renderItem={({ item }) => <AppointmentCard appointment={item} onPress={() => navigation.navigate("PatientAppointmentDetails", { appointmentId: item.id })} />}
          ListEmptyComponent={
            <EmptyState message={tab === "upcoming" ? "No upcoming sessions." : "No past sessions yet."} />
          }
        />
      )}
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  tabs: { flexDirection: "row", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: vs(12) },
  content: { paddingHorizontal: spacing.lg, paddingBottom: vs(40), flexGrow: 1 },
  day: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginTop: vs(8), marginBottom: vs(8) },
});
