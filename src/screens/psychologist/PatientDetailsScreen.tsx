import React, { useCallback, useState } from "react";
import { Linking, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Badge, Card, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import API from "api/axios";
import { getPatientDayPlanSummary } from "api/dayPlan";
import { getPatientSharedJournal } from "api/journal";
import { usePresence } from "context/PresenceContext";
import { PsychologistStackParams } from "navigation/types/navigation";
import { chatDayLabel, clockTime, friendlyDay, localDateKey, parseServerTime } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

type Props = NativeStackScreenProps<PsychologistStackParams, "PatientDetails">;
type IconName = React.ComponentProps<typeof Ionicons>["name"];

type Details = {
  patientId: number;
  patientUserId: number;
  fullName: string;
  email: string | null;
  phoneNumber: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  isActive: boolean;
  memberSince: string;
  chatSessionId: number | null;
};

type Overview = {
  lastCheckIn: { score: number | null; at: Date } | null;
  checkIns: number;
  nextSession: any | null;
  nextStart: Date | null;
  plannedDays: number | null;
  eveningRating: number | null;
  sharedEntries: number | null;
};

const EMPTY_OVERVIEW: Overview = {
  lastCheckIn: null,
  checkIns: 0,
  nextSession: null,
  nextStart: null,
  plannedDays: null,
  eveningRating: null,
  sharedEntries: null,
};

const initialsOf = (name: string) => {
  const p = name.trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] ?? "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
};

/** One patient, as their psychologist sees it: contact, how they are doing, and the way into everything else. */
export default function PatientDetailsScreen({ route, navigation }: Props) {
  const { patientId, patient } = route.params;
  const { presence } = usePresence();

  const [details, setDetails] = useState<Details | null>(null);
  const [overview, setOverview] = useState<Overview>(EMPTY_OVERVIEW);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [d, history, appts, plans, journal] = await Promise.allSettled([
      API.get(`/patients/${patientId}`),
      API.get(`/moodtest/patient/${patientId}/history`),
      API.get("/Appointment/GetPsychologistAppointments"),
      getPatientDayPlanSummary(patientId, 30),
      getPatientSharedJournal(patientId),
    ]);

    if (d.status === "fulfilled") {
      setDetails(d.value.data);
      setError(false);
    } else {
      setError(true);
    }

    const next: Overview = { ...EMPTY_OVERVIEW };
    if (history.status === "fulfilled" && Array.isArray(history.value.data)) {
      const items = [...history.value.data].sort(
        (a: any, b: any) => parseServerTime(b.startTimeUtc).getTime() - parseServerTime(a.startTimeUtc).getTime()
      );
      next.checkIns = items.length;
      if (items[0]) next.lastCheckIn = { score: items[0].score ?? null, at: parseServerTime(items[0].startTimeUtc) };
    }
    if (appts.status === "fulfilled" && Array.isArray(appts.value.data)) {
      const upcoming = appts.value.data
        .filter((a: any) => (a.patientId ?? a.PatientId) === patientId)
        .filter((a: any) => !/cancel|complet|noshow|no show/i.test(String(a.status ?? a.Status)) && ![1, 2, 3].includes(a.status))
        .map((a: any) => ({ a, start: new Date(a.startTime ?? a.StartTime) }))
        .filter((x: any) => x.start.getTime() >= Date.now())
        .sort((x: any, y: any) => x.start.getTime() - y.start.getTime())[0];
      if (upcoming) {
        next.nextSession = upcoming.a;
        next.nextStart = upcoming.start;
      }
    }
    if (plans.status === "fulfilled") {
      next.plannedDays = plans.value.plannedDays;
      next.eveningRating = plans.value.averageEveningRating;
    }
    if (journal.status === "fulfilled") next.sharedEntries = journal.value.length;
    setOverview(next);
    setLoading(false);
  }, [patientId]);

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

  const name = details?.fullName || patient?.patientName || "Patient";
  const userId = details?.patientUserId ?? patient?.patientUserId;
  const chatSessionId = details?.chatSessionId ?? patient?.chatSessionId ?? null;
  const online = userId != null && presence[userId] === true;

  const openChat = () => {
    if (!chatSessionId || userId == null) return;
    navigation.navigate("TherapistChat", { chatSessionId, partnerId: userId, partnerName: name });
  };
  const call = (number?: string | null) => number && Linking.openURL(`tel:${number.replace(/\s/g, "")}`);

  const header = <ScreenHeader title="Patient" leftAction={{ type: "back", onPress: () => navigation.goBack() }} />;

  if (loading)
    return (
      <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
        {header}
        <LoadingView message="Loading patient…" />
      </AppSaveView>
    );

  if (error && !details)
    return (
      <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
        {header}
        <EmptyState
          message="We couldn't load this patient."
          actionLabel="Retry"
          onAction={() => {
            setLoading(true);
            load();
          }}
        />
      </AppSaveView>
    );

  const since = details?.memberSince
    ? parseServerTime(details.memberSince).toLocaleDateString("en-GB", { month: "long", year: "numeric" })
    : null;

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      {header}
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
      >
        {/* ---------- who ---------- */}
        <Card style={styles.profile}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initialsOf(name)}</Text>
            {online && <View style={styles.onlineDot} />}
          </View>
          <Text style={styles.name}>{name}</Text>
          {!!details?.email && <Text style={styles.email}>{details.email}</Text>}
          <View style={styles.badges}>
            <Badge text={details?.isActive === false ? "Inactive" : "Active"} kind={details?.isActive === false ? "neutral" : "good"} />
            {!!since && <Text style={styles.since}>Patient since {since}</Text>}
          </View>

          <View style={styles.actions}>
            <Action icon="chatbubble-ellipses-outline" label="Message" onPress={openChat} disabled={!chatSessionId} />
            <Action icon="calendar-outline" label="Book" onPress={() => navigation.navigate("Calendar")} />
            <Action icon="document-text-outline" label="Notes" onPress={() => navigation.navigate("SessionNotes", { patientId, patientName: name })} />
          </View>
        </Card>

        {/* ---------- how they are doing ---------- */}
        <Text style={styles.section}>Overview</Text>
        <View style={styles.grid}>
          <Tile
            icon="happy-outline"
            title="Check-ins"
            value={overview.lastCheckIn?.score != null ? String(overview.lastCheckIn.score) : "–"}
            caption={overview.lastCheckIn ? `last ${chatDayLabel(overview.lastCheckIn.at).toLowerCase()}` : "none yet"}
            onPress={() => navigation.navigate("MoodHistory", { patientId, patientName: name })}
          />
          <Tile
            icon="calendar-outline"
            title="Next session"
            value={overview.nextStart ? clockTime(overview.nextStart) : "–"}
            caption={overview.nextStart ? friendlyDay(localDateKey(overview.nextStart)) : "not booked"}
            onPress={() =>
              overview.nextSession
                ? navigation.navigate("AppointmentDetails", { appointment: overview.nextSession })
                : navigation.navigate("Calendar")
            }
          />
          <Tile
            icon="sunny-outline"
            title="Daily plans"
            value={overview.plannedDays != null ? String(overview.plannedDays) : "–"}
            caption={
              overview.eveningRating != null ? `days · evening ${overview.eveningRating}/5` : "days planned (30 d)"
            }
            onPress={() => navigation.navigate("PatientDayPlans", { patientId, patientName: name })}
          />
          <Tile
            icon="book-outline"
            title="Shared journal"
            value={overview.sharedEntries != null ? String(overview.sharedEntries) : "–"}
            caption={overview.sharedEntries === 1 ? "entry shared" : "entries shared"}
            onPress={() => navigation.navigate("PatientJournal", { patientId, patientName: name })}
          />
        </View>

        {/* ---------- contact ---------- */}
        <Text style={styles.section}>Contact</Text>
        <Card style={styles.list}>
          <Row icon="call-outline" label="Phone" value={details?.phoneNumber || "Not given"} onPress={details?.phoneNumber ? () => call(details.phoneNumber) : undefined} />
          <View style={styles.divider} />
          <Row
            icon="alert-circle-outline"
            label="Emergency contact"
            value={
              details?.emergencyContactName
                ? `${details.emergencyContactName}${details.emergencyContactPhone ? ` · ${details.emergencyContactPhone}` : ""}`
                : "Not given"
            }
            tint={colors.dangerStrong}
            onPress={details?.emergencyContactPhone ? () => call(details.emergencyContactPhone) : undefined}
          />
        </Card>

        {/* ---------- records ---------- */}
        <Text style={styles.section}>Records</Text>
        <Card style={styles.list}>
          <Row icon="analytics-outline" label="Mood history" value={`${overview.checkIns} check-ins`} onPress={() => navigation.navigate("MoodHistory", { patientId, patientName: name })} />
          <View style={styles.divider} />
          <Row icon="document-text-outline" label="Session notes" onPress={() => navigation.navigate("SessionNotes", { patientId, patientName: name })} />
          <View style={styles.divider} />
          <Row icon="sunny-outline" label="Daily plans & reflections" onPress={() => navigation.navigate("PatientDayPlans", { patientId, patientName: name })} />
          <View style={styles.divider} />
          <Row icon="book-outline" label="Shared journal" onPress={() => navigation.navigate("PatientJournal", { patientId, patientName: name })} />
        </Card>
      </ScrollView>
    </AppSaveView>
  );
}

/* ---------------- pieces ---------------- */

function Action({ icon, label, onPress, disabled }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <TouchableOpacity style={[styles.action, disabled && { opacity: 0.4 }]} onPress={onPress} disabled={disabled} activeOpacity={0.85}>
      <Ionicons name={icon} size={s(20)} color={colors.brand} />
      <Text style={styles.actionText}>{label}</Text>
    </TouchableOpacity>
  );
}

function Tile({ icon, title, value, caption, onPress }: { icon: IconName; title: string; value: string; caption: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.tile} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.tileTop}>
        <Ionicons name={icon} size={s(16)} color={colors.brandAccent} />
        <Text style={styles.tileTitle}>{title}</Text>
      </View>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileCaption} numberOfLines={1}>
        {caption}
      </Text>
    </TouchableOpacity>
  );
}

function Row({ icon, label, value, tint, onPress }: { icon: IconName; label: string; value?: string; tint?: string; onPress?: () => void }) {
  const body = (
    <>
      <Ionicons name={icon} size={s(19)} color={tint ?? colors.brand} />
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {!!value && <Text style={styles.rowValue}>{value}</Text>}
      </View>
      {onPress && <Ionicons name="chevron-forward" size={s(16)} color={colors.subtle} />}
    </>
  );
  return onPress ? (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      {body}
    </TouchableOpacity>
  ) : (
    <View style={styles.row}>{body}</View>
  );
}

/* ---------------- styles ---------------- */

const AVATAR = s(72);

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },

  profile: { alignItems: "center", paddingVertical: vs(18) },
  avatar: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: s(26), fontWeight: weight.black, color: colors.brand },
  onlineDot: {
    position: "absolute",
    right: 2,
    bottom: 2,
    width: s(16),
    height: s(16),
    borderRadius: s(8),
    backgroundColor: "#22c55e",
    borderWidth: 3,
    borderColor: colors.surface,
  },
  name: { marginTop: vs(10), fontSize: s(20), fontWeight: weight.heavy, color: colors.ink, textAlign: "center" },
  email: { marginTop: 2, fontSize: font.small, color: colors.muted },
  badges: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: vs(10) },
  since: { fontSize: font.caption, color: colors.muted },
  actions: { flexDirection: "row", gap: spacing.md, marginTop: vs(16), alignSelf: "stretch" },
  action: { flex: 1, alignItems: "center", gap: 4, paddingVertical: vs(10), borderRadius: radius.md, backgroundColor: colors.brandSoft },
  actionText: { fontSize: font.small, fontWeight: weight.bold, color: colors.brand },

  section: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginTop: vs(18), marginBottom: vs(8) },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  tile: {
    width: "47.5%",
    padding: s(12),
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tileTop: { flexDirection: "row", alignItems: "center", gap: 5 },
  tileTitle: { fontSize: font.caption, fontWeight: weight.bold, color: colors.muted },
  tileValue: { marginTop: vs(6), fontSize: s(22), fontWeight: weight.black, color: colors.ink },
  tileCaption: { fontSize: font.caption, color: colors.muted },

  list: { paddingVertical: 0, paddingHorizontal: spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: vs(13) },
  rowLabel: { fontSize: font.body, fontWeight: weight.semibold, color: colors.ink },
  rowValue: { marginTop: 1, fontSize: font.small, color: colors.muted },
  divider: { height: 1, backgroundColor: colors.border },
});
