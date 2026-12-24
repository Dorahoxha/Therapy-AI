import React, { useCallback, useMemo, useState } from "react";
import { RefreshControl, SectionList, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Badge, Card, Chip, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import API from "api/axios";
import { PsychologistStackParams } from "navigation/types/navigation";
import { appointmentBadge, normalizeAppointmentStatus, AppointmentStatus } from "utils/appointments";
import { clockTime, friendlyDay, localDateKey } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

type NavProps = NativeStackNavigationProp<PsychologistStackParams>;

type Item = {
  raw: any;
  id: number;
  start: Date;
  dateKey: string;
  patientName: string;
  type: string;
  status: AppointmentStatus;
};

type When = "upcoming" | "past";
type Filter = "all" | "Scheduled" | "Completed" | "NoShow" | "Cancelled";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "Scheduled", label: "Scheduled" },
  { key: "Completed", label: "Completed" },
  { key: "NoShow", label: "Missed" },
  { key: "Cancelled", label: "Cancelled" },
];

/** Every session of the psychologist: upcoming (soonest first) or past (newest first), by day, with search and filters. */
export default function AppointmentsListScreen() {
  const navigation = useNavigation<NavProps>();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [when, setWhen] = useState<When>("upcoming");
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    try {
      setError(false);
      const res = await API.get("/Appointment/GetPsychologistAppointments");
      const list: any[] = Array.isArray(res.data) ? res.data : [];
      setItems(
        list
          .map((a) => {
            const start = new Date(a.startTime ?? a.StartTime);
            return {
              raw: a,
              id: a.id ?? a.Id,
              start,
              dateKey: localDateKey(start),
              patientName: a.patientName ?? a.PatientName ?? "Patient",
              type: a.type ?? a.Type ?? "therapy",
              status: normalizeAppointmentStatus(a.status ?? a.Status),
            } as Item;
          })
          .filter((x) => !isNaN(x.start.getTime()))
      );
    } catch (e: any) {
      console.log("appointments error:", e?.response?.status);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  // Past sessions still "Scheduled" need the psychologist to mark them completed or missed
  const needsUpdate = (x: Item) => x.status === "Scheduled" && x.start.getTime() < Date.now();
  const toUpdate = items.filter(needsUpdate).length;

  const sections = useMemo(() => {
    const now = Date.now();
    const q = search.trim().toLowerCase();
    const list = items
      .filter((x) => (when === "upcoming" ? x.start.getTime() >= now : x.start.getTime() < now))
      .filter((x) => filter === "all" || x.status === filter || (filter === "Scheduled" && x.status === "InProgress"))
      .filter((x) => !q || x.patientName.toLowerCase().includes(q))
      .sort((a, b) => (when === "upcoming" ? a.start.getTime() - b.start.getTime() : b.start.getTime() - a.start.getTime()));

    const byDay = new Map<string, Item[]>();
    list.forEach((x) => byDay.set(x.dateKey, [...(byDay.get(x.dateKey) ?? []), x]));
    return [...byDay.entries()].map(([key, data]) => ({ key, title: friendlyDay(key), data }));
  }, [items, when, filter, search]);

  const renderItem = ({ item }: { item: Item }) => {
    const late = needsUpdate(item);
    const badge = late ? { text: "Needs update", kind: "warn" as const } : appointmentBadge(item.status);
    return (
      <Card
        style={[styles.row, item.status === "Cancelled" && styles.dim]}
        onPress={() => navigation.navigate("AppointmentDetails", { appointment: item.raw })}
      >
        <Text style={styles.time}>{clockTime(item.start)}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>
            {item.patientName}
          </Text>
          <Text style={styles.sub}>{item.type.charAt(0).toUpperCase() + item.type.slice(1)} session</Text>
        </View>
        <Badge text={badge.text} kind={badge.kind} />
      </Card>
    );
  };

  let body: React.ReactNode;
  if (loading) body = <LoadingView message="Loading sessions…" />;
  else if (error && items.length === 0)
    body = (
      <EmptyState
        message="We couldn't load your sessions."
        actionLabel="Retry"
        onAction={() => {
          setLoading(true);
          load();
        }}
      />
    );
  else
    body = (
      <SectionList
        sections={sections}
        keyExtractor={(x) => String(x.id)}
        renderItem={renderItem}
        renderSectionHeader={({ section }) => <Text style={styles.day}>{section.title}</Text>}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        ListHeaderComponent={
          when === "past" && toUpdate > 0 ? (
            <View style={styles.notice}>
              <Ionicons name="alert-circle-outline" size={s(18)} color={colors.warning} />
              <Text style={styles.noticeText}>
                {toUpdate} past {toUpdate === 1 ? "session is" : "sessions are"} still “Scheduled”. Open them to mark them completed or missed.
              </Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <Text style={styles.empty}>
            {search.trim() ? `No sessions for “${search.trim()}”.` : when === "upcoming" ? "No upcoming sessions." : "No past sessions."}
          </Text>
        }
      />
    );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader
        title="Sessions"
        leftAction={{ type: "back", onPress: () => navigation.goBack() }}
        right={
          <TouchableOpacity onPress={() => navigation.navigate("CreateAppointment", {})} hitSlop={10} accessibilityLabel="New session">
            <Ionicons name="add-circle-outline" size={s(23)} color={colors.brand} />
          </TouchableOpacity>
        }
      />

      <View style={styles.top}>
        <View style={styles.segment}>
          {(["upcoming", "past"] as When[]).map((w) => (
            <TouchableOpacity key={w} style={[styles.segmentBtn, when === w && styles.segmentOn]} onPress={() => setWhen(w)}>
              <Text style={[styles.segmentText, when === w && styles.segmentTextOn]}>
                {w === "upcoming" ? "Upcoming" : `Past${toUpdate ? ` (${toUpdate})` : ""}`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={s(16)} color={colors.subtle} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search by patient"
            placeholderTextColor={colors.subtle}
            style={styles.search}
          />
          {!!search && (
            <TouchableOpacity onPress={() => setSearch("")} hitSlop={10}>
              <Ionicons name="close-circle" size={s(16)} color={colors.subtle} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.chips}>
          {FILTERS.map((f) => (
            <Chip key={f.key} label={f.label} active={filter === f.key} onPress={() => setFilter(f.key)} />
          ))}
        </View>
      </View>

      {body}
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  top: { paddingHorizontal: spacing.lg, paddingTop: vs(12) },
  segment: { flexDirection: "row", backgroundColor: colors.surfaceSunken, borderRadius: radius.pill, padding: 3 },
  segmentBtn: { flex: 1, alignItems: "center", paddingVertical: vs(8), borderRadius: radius.pill },
  segmentOn: { backgroundColor: colors.surface, shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  segmentText: { fontSize: font.small, fontWeight: weight.bold, color: colors.muted },
  segmentTextOn: { color: colors.brand },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: vs(10),
    paddingHorizontal: spacing.md,
    height: s(40),
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  search: { flex: 1, fontSize: font.body, color: colors.ink, paddingVertical: 0 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: vs(10) },

  list: { padding: spacing.lg, paddingBottom: vs(40), flexGrow: 1 },
  day: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginTop: vs(10), marginBottom: vs(8) },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: vs(8), padding: s(12) },
  dim: { opacity: 0.55 },
  time: { width: s(50), fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  name: { fontSize: font.body, fontWeight: weight.heavy, color: colors.ink },
  sub: { marginTop: 2, fontSize: font.small, color: colors.muted },
  notice: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.warningSoft,
    marginBottom: vs(6),
  },
  noticeText: { flex: 1, fontSize: font.small, lineHeight: s(18), color: colors.warning },
  empty: { textAlign: "center", color: colors.muted, fontSize: font.body, marginTop: vs(30) },
});
