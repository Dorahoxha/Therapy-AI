import React, { useCallback, useMemo, useState } from "react";
import { Animated, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { s, vs } from "react-native-size-matters";
import API from "api/axios";
import { BrandShapes } from "components/auth/BrandBackground";
import NotificationButton from "components/buttons/NotificationButton";
import HomeSkeleton from "components/home/HomeSkeleton";
import QuickTools, { QuickTool } from "components/home/QuickTools";
import { Badge, BadgeKind, Card, FocusedStatusBar, SectionTitle } from "components/ui";
import { PsychologistStackParams } from "navigation/types/navigation";
import { clockTime, friendlyDay, localDateKey } from "utils/dates";
import { colors, font, gradients, radius, spacing, weight } from "styles/theme";

type NavProps = NativeStackNavigationProp<PsychologistStackParams>;

type Status = "Scheduled" | "InProgress" | "Completed" | "Cancelled" | "NoShow" | "Unknown";

type Appointment = {
  id: number;
  date: string; // yyyy-MM-dd
  startTime: string; // local wall-clock time from the API
  start: Date;
  patientId: number;
  status: Status;
  type: string;
  patientName: string;
};

type Patient = { id: number; name: string };

/* ---------------- helpers ---------------- */

const STATUS_BY_NUMBER: Status[] = ["Scheduled", "Completed", "Cancelled", "NoShow", "InProgress"];

function normalizeStatus(raw: any): Status {
  if (typeof raw === "number") return STATUS_BY_NUMBER[raw] ?? "Unknown";
  const s = String(raw ?? "").trim().toLowerCase().replace(/[\s-]/g, "");
  if (s === "scheduled") return "Scheduled";
  if (s === "completed") return "Completed";
  if (s === "cancelled" || s === "canceled") return "Cancelled";
  if (s === "noshow") return "NoShow";
  if (s === "inprogress") return "InProgress";
  return "Unknown";
}

const STATUS_BADGE: Record<Status, { text: string; kind: BadgeKind }> = {
  Scheduled: { text: "Scheduled", kind: "info" },
  InProgress: { text: "In progress", kind: "info" },
  Completed: { text: "Completed", kind: "good" },
  Cancelled: { text: "Cancelled", kind: "bad" },
  NoShow: { text: "Missed", kind: "warn" },
  Unknown: { text: "—", kind: "neutral" },
};

const isActive = (a: Appointment) => a.status === "Scheduled" || a.status === "InProgress";

function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

/** "in 25 min", "in 2 h", "now" */
function countdown(start: Date) {
  const min = Math.round((start.getTime() - Date.now()) / 60000);
  if (min <= 0) return "now";
  if (min < 60) return `in ${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `in ${h} h ${m} min` : `in ${h} h`;
}

function startOfWeek(d = new Date()) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // Monday
  return x;
}

// Search by date: "12/2", "12.02.2026", "12 feb", "feb", also Albanian month names
const MONTHS: Record<string, number> = {
  jan: 1, january: 1, janar: 1, feb: 2, february: 2, shkurt: 2, mar: 3, march: 3, mars: 3, apr: 4, april: 4, prill: 4,
  may: 5, maj: 5, jun: 6, june: 6, qershor: 6, jul: 7, july: 7, korrik: 7, aug: 8, august: 8, gusht: 8,
  sep: 9, sept: 9, september: 9, shtator: 9, oct: 10, october: 10, tetor: 10, nov: 11, november: 11, nentor: 11, nëntor: 11,
  dec: 12, december: 12, dhjetor: 12,
};

function parseDateQuery(q: string): { day?: number; month?: number; year?: number } | null {
  const m1 = q.match(/^(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?$/);
  if (m1) {
    const yearRaw = m1[3] ? Number(m1[3]) : undefined;
    return { day: Number(m1[1]), month: Number(m1[2]), year: yearRaw && yearRaw < 100 ? 2000 + yearRaw : yearRaw };
  }
  const m2 = q.match(/^(\d{1,2})\s+([a-zçë]+)(?:\s+(\d{4}))?$/i);
  if (m2 && MONTHS[m2[2]]) return { day: Number(m2[1]), month: MONTHS[m2[2]], year: m2[3] ? Number(m2[3]) : undefined };
  if (MONTHS[q]) return { month: MONTHS[q] };
  return null;
}

/* ---------------- screen ---------------- */

/** Psychologist dashboard: today's sessions, the next one, quick numbers, search and tools. */
export default function PsychHomeScreen() {
  const navigation = useNavigation<NavProps>();
  const insets = useSafeAreaInsets();

  const [firstName, setFirstName] = useState("");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [fade] = useState(() => new Animated.Value(0));

  const load = useCallback(async () => {
    const [me, appts, pats] = await Promise.allSettled([
      API.get("/Account/me"),
      API.get("/Appointment/GetPsychologistAppointments"),
      API.get("/patients/my-patients"),
    ]);

    if (me.status === "fulfilled") setFirstName(me.value.data?.firstName ?? "");

    if (appts.status === "fulfilled") {
      const raw: any[] = Array.isArray(appts.value.data) ? appts.value.data : [];
      setAppointments(
        raw
          .map((a) => {
            const startTime: string = a.startTime ?? a.StartTime;
            return {
              id: a.id ?? a.Id,
              date: a.date ?? a.Date ?? (startTime ?? "").slice(0, 10),
              startTime,
              start: new Date(startTime),
              patientId: a.patientId ?? a.PatientId,
              status: normalizeStatus(a.status ?? a.Status),
              type: a.type ?? a.Type ?? "therapy",
              patientName: a.patientName ?? a.PatientName ?? "Patient",
            } as Appointment;
          })
          .filter((a) => !isNaN(a.start.getTime()))
      );
    }

    if (pats.status === "fulfilled") {
      const raw: any[] = Array.isArray(pats.value.data) ? pats.value.data : [];
      setPatients(raw.map((p) => ({ id: p.patientId ?? p.id, name: p.fullName ?? p.name ?? "" })));
    }

    setError(appts.status === "rejected" && pats.status === "rejected");
    setLoaded(true);
    Animated.timing(fade, { toValue: 1, duration: 280, useNativeDriver: true }).start();
  }, [fade]);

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

  /* ---------- derived ---------- */

  const todayKey = localDateKey();
  const today = useMemo(
    () => appointments.filter((a) => localDateKey(a.start) === todayKey).sort((a, b) => a.start.getTime() - b.start.getTime()),
    [appointments, todayKey]
  );
  const todayActive = today.filter(isActive);

  const next = useMemo(
    () =>
      appointments
        .filter((a) => isActive(a) && a.start.getTime() >= Date.now() - 50 * 60000) // still running counts
        .sort((a, b) => a.start.getTime() - b.start.getTime())[0],
    [appointments]
  );

  const weekCount = useMemo(() => {
    const from = startOfWeek().getTime();
    const to = from + 7 * 86_400_000;
    return appointments.filter((a) => isActive(a) && a.start.getTime() >= from && a.start.getTime() < to).length;
  }, [appointments]);

  const q = search.trim().toLowerCase();
  const results = useMemo(() => {
    if (!q) return null;
    const dq = parseDateQuery(q);
    const pats = patients.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 8);
    const appts = appointments
      .filter((a) => a.status !== "Cancelled")
      .filter((a) => {
        if (a.patientName.toLowerCase().includes(q)) return true;
        if (!dq) return false;
        if (dq.year && dq.year !== a.start.getFullYear()) return false;
        if (dq.month && dq.month !== a.start.getMonth() + 1) return false;
        if (dq.day && dq.day !== a.start.getDate()) return false;
        return true;
      })
      .sort((a, b) => b.start.getTime() - a.start.getTime())
      .slice(0, 10);
    return { pats, appts };
  }, [q, patients, appointments]);

  // The patients live in the Chat tab: switch to it instead of opening a second copy of the list here
  const openPatients = () => (navigation.getParent() as any)?.navigate("PsychChat");

  const openAppointment = (a: Appointment) =>
    // the details screen reads the same fields it always received from this list
    navigation.navigate("AppointmentDetails", { appointment: a as any });

  const tools: QuickTool[] = [
    {
      key: "patients",
      label: "Patients",
      icon: "people",
      caption: `${patients.length} in your care`,
      colors: ["#2F6F83", "#4494B0"],
      onPress: openPatients,
    },
    {
      key: "calendar",
      label: "Calendar",
      icon: "calendar",
      caption: "Plan and book sessions",
      colors: ["#6468C9", "#3D3E96"],
      onPress: () => navigation.navigate("Calendar"),
    },
    {
      key: "appointments",
      label: "Appointments",
      icon: "list",
      caption: "All sessions",
      colors: ["#D48C4E", "#B0603E"],
      onPress: () => navigation.navigate("AppointmentList"),
    },
    {
      key: "checkin",
      label: "Check-in",
      icon: "clipboard",
      caption: "Edit the daily questions",
      colors: ["#B05A7A", "#7E3A5F"],
      onPress: () => navigation.navigate("MoodTemplateEditor"),
    },
    {
      key: "exercises",
      label: "Exercises",
      icon: "leaf",
      caption: "Mindfulness content",
      colors: ["#5E9A62", "#2F6F4F"],
      onPress: () => navigation.navigate("MindfulnessManageExercises"),
    },
  ];

  const subtitle = !loaded
    ? " "
    : todayActive.length === 0
      ? "No sessions today"
      : `${todayActive.length} ${todayActive.length === 1 ? "session" : "sessions"} today`;

  /* ---------- render ---------- */

  return (
    <View style={styles.screen}>
      <FocusedStatusBar style="light" />

      <LinearGradient colors={gradients.psychologist} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.header, { paddingTop: insets.top + vs(14) }]}>
        <BrandShapes />
        <View style={styles.topRow}>
          <Text style={styles.date}>{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</Text>
          <NotificationButton compact />
        </View>
        <Text style={styles.hello} numberOfLines={1} adjustsFontSizeToFit>
          {greeting()}
          {firstName ? `, ${firstName}` : ""}
        </Text>
        <Text style={styles.sub}>{subtitle}</Text>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={s(16)} color={colors.subtle} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search a patient or a date (12/2, 12 feb)"
            placeholderTextColor={colors.subtle}
            style={styles.search}
            returnKeyType="search"
          />
          {!!search && (
            <TouchableOpacity onPress={() => setSearch("")} hitSlop={10}>
              <Ionicons name="close-circle" size={s(16)} color={colors.subtle} />
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
      >
        {results ? (
          /* ---------- search results ---------- */
          <View>
            {results.pats.length > 0 && (
              <>
                <SectionTitle>Patients</SectionTitle>
                {results.pats.map((p) => (
                  <Card key={`p-${p.id}`} style={styles.row} onPress={() => navigation.navigate("PatientDetails", { patientId: p.id } as any)}>
                    <Avatar name={p.name} />
                    <Text style={styles.rowTitle}>{p.name}</Text>
                    <Ionicons name="chevron-forward" size={s(16)} color={colors.subtle} />
                  </Card>
                ))}
              </>
            )}
            {results.appts.length > 0 && (
              <>
                <SectionTitle>Appointments</SectionTitle>
                {results.appts.map((a) => (
                  <SessionRow key={`a-${a.id}`} a={a} showDay onPress={() => openAppointment(a)} />
                ))}
              </>
            )}
            {results.pats.length === 0 && results.appts.length === 0 && <Text style={styles.empty}>No results for “{search.trim()}”.</Text>}
          </View>
        ) : !loaded ? (
          <HomeSkeleton />
        ) : (
          <Animated.View style={{ opacity: fade }}>
            {error && <Text style={styles.error}>Some information could not be loaded. Pull down to try again.</Text>}

            {/* ---------- numbers ---------- */}
            <View style={styles.stats}>
              <Stat icon="people-outline" value={patients.length} label="Patients" onPress={openPatients} />
              <Stat icon="today-outline" value={todayActive.length} label="Today" onPress={() => navigation.navigate("Calendar")} />
              <Stat icon="calendar-outline" value={weekCount} label="This week" onPress={() => navigation.navigate("AppointmentList")} />
            </View>

            {/* ---------- next session ---------- */}
            {next ? (
              <TouchableOpacity activeOpacity={0.9} onPress={() => openAppointment(next)}>
                <LinearGradient colors={["#3C9A8A", "#2F6F83"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.next}>
                  <View pointerEvents="none" style={styles.nextShape} />
                  <Text style={styles.nextLabel}>NEXT SESSION</Text>
                  <View style={styles.nextRow}>
                    <Avatar name={next.patientName} light />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.nextName} numberOfLines={1}>
                        {next.patientName}
                      </Text>
                      <Text style={styles.nextTime}>
                        {friendlyDay(localDateKey(next.start))} · {clockTime(next.start)}
                      </Text>
                    </View>
                    <View style={styles.countdown}>
                      <Text style={styles.countdownText}>{countdown(next.start)}</Text>
                    </View>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            ) : (
              <Card style={styles.noNext}>
                <Ionicons name="cafe-outline" size={s(22)} color={colors.brand} />
                <Text style={styles.noNextText}>No upcoming sessions. Book one from the calendar.</Text>
              </Card>
            )}

            {/* ---------- today ---------- */}
            <View style={styles.sectionRow}>
              <SectionTitle>Today</SectionTitle>
              <Text style={styles.link} onPress={() => navigation.navigate("Calendar")}>
                Calendar
              </Text>
            </View>
            {today.length === 0 ? (
              <Text style={styles.empty}>Nothing scheduled for today.</Text>
            ) : (
              today.map((a) => <SessionRow key={a.id} a={a} onPress={() => openAppointment(a)} />)
            )}

            {/* ---------- tools ---------- */}
            <SectionTitle>Tools</SectionTitle>
            <QuickTools tools={tools} />
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

/* ---------------- pieces ---------------- */

function Avatar({ name, light }: { name: string; light?: boolean }) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials = ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
  return (
    <View style={[styles.avatar, light && styles.avatarLight]}>
      <Text style={[styles.avatarText, light && styles.avatarTextLight]}>{initials}</Text>
    </View>
  );
}

function SessionRow({ a, onPress, showDay }: { a: Appointment; onPress: () => void; showDay?: boolean }) {
  const past = a.start.getTime() < Date.now() && a.status === "Scheduled";
  const badge = STATUS_BADGE[a.status];
  return (
    <Card style={[styles.row, a.status === "Cancelled" && styles.dim]} onPress={onPress}>
      <View style={styles.timeCol}>
        <Text style={[styles.time, past && styles.timePast]}>{clockTime(a.start)}</Text>
        {showDay && <Text style={styles.day}>{a.start.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</Text>}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {a.patientName}
        </Text>
        <Text style={styles.rowSub}>{a.type.charAt(0).toUpperCase() + a.type.slice(1)} session</Text>
      </View>
      <Badge text={badge.text} kind={badge.kind} />
    </Card>
  );
}

function Stat({
  icon,
  value,
  label,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  value: number;
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.stat} onPress={onPress} activeOpacity={0.85}>
      <Ionicons name={icon} size={s(18)} color={colors.brandAccent} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

/* ---------------- styles ---------------- */

const AVATAR = s(40);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },

  header: {
    paddingHorizontal: s(20),
    paddingBottom: vs(16),
    borderBottomLeftRadius: s(28),
    borderBottomRightRadius: s(28),
    overflow: "hidden",
  },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  date: { fontSize: font.small, color: "rgba(255,255,255,0.88)", fontWeight: weight.semibold },
  hello: { marginTop: vs(6), fontSize: s(21), fontWeight: weight.heavy, color: "#fff" },
  sub: { marginTop: 1, fontSize: font.small, color: "rgba(255,255,255,0.9)" },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: vs(14),
    paddingHorizontal: spacing.md,
    height: s(42),
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  search: { flex: 1, fontSize: font.body, color: colors.ink, paddingVertical: 0 },

  content: { padding: spacing.lg, paddingBottom: vs(40) },
  error: { fontSize: font.small, color: colors.danger, marginBottom: vs(10) },

  stats: { flexDirection: "row", gap: spacing.md, marginBottom: vs(14) },
  stat: {
    flex: 1,
    alignItems: "center",
    paddingVertical: vs(12),
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: { marginTop: 4, fontSize: s(22), fontWeight: weight.black, color: colors.ink },
  statLabel: { fontSize: font.caption, color: colors.muted },

  next: { borderRadius: radius.lg + 4, padding: s(16), overflow: "hidden", marginBottom: vs(6) },
  nextShape: {
    position: "absolute",
    right: -s(40),
    top: -s(40),
    width: s(140),
    height: s(140),
    borderRadius: s(70),
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  nextLabel: { fontSize: font.caption, fontWeight: weight.black, letterSpacing: 1, color: "rgba(255,255,255,0.85)" },
  nextRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: vs(10) },
  nextName: { fontSize: s(18), fontWeight: weight.heavy, color: "#fff" },
  nextTime: { marginTop: 2, fontSize: font.small, color: "rgba(255,255,255,0.9)" },
  countdown: { backgroundColor: "rgba(255,255,255,0.22)", borderRadius: radius.pill, paddingHorizontal: s(10), paddingVertical: vs(5) },
  countdownText: { color: "#fff", fontWeight: weight.heavy, fontSize: font.caption },

  noNext: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: vs(6) },
  noNextText: { flex: 1, fontSize: font.body, color: colors.inkSoft },

  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  link: { fontSize: font.small, fontWeight: weight.heavy, color: colors.brandAccent, marginTop: vs(8) },

  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: vs(8), padding: s(12) },
  dim: { opacity: 0.55 },
  timeCol: { width: s(52) },
  time: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  timePast: { color: colors.subtle },
  day: { fontSize: font.caption, color: colors.muted },
  rowTitle: { flex: 1, fontSize: font.body, fontWeight: weight.heavy, color: colors.ink },
  rowSub: { marginTop: 2, fontSize: font.small, color: colors.muted },

  avatar: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  avatarLight: { backgroundColor: "rgba(255,255,255,0.25)" },
  avatarText: { fontSize: font.body, fontWeight: weight.heavy, color: colors.brand },
  avatarTextLight: { color: "#fff" },

  empty: { fontSize: font.body, color: colors.muted, marginBottom: vs(6) },
});
