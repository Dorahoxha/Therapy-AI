import React, { useCallback, useMemo, useState } from "react";
import { Alert, Modal, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import MonthCalendar from "components/calendar/MonthCalendar";
import { Badge, BadgeKind, Card, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import API from "api/axios";
import { PsychologistStackParams } from "navigation/types/navigation";
import { clockTime, dateFromKey, friendlyDay, localDateKey } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

type NavProps = NativeStackNavigationProp<PsychologistStackParams>;
type Status = "Scheduled" | "Completed" | "Cancelled" | "NoShow" | "InProgress" | "Unknown";

type Session = {
  raw: any; // passed on to the details / edit screens as they expect it
  id: number;
  start: Date;
  dateKey: string;
  patientName: string;
  type: string;
  status: Status;
};

const STATUS_BY_NUMBER: Status[] = ["Scheduled", "Completed", "Cancelled", "NoShow", "InProgress"];
function normalizeStatus(raw: any): Status {
  if (typeof raw === "number") return STATUS_BY_NUMBER[raw] ?? "Unknown";
  const s = String(raw ?? "").toLowerCase().replace(/[\s-]/g, "");
  if (s === "scheduled") return "Scheduled";
  if (s === "completed") return "Completed";
  if (s.startsWith("cancel")) return "Cancelled";
  if (s === "noshow") return "NoShow";
  if (s === "inprogress") return "InProgress";
  return "Unknown";
}

const BADGE: Record<Status, { text: string; kind: BadgeKind }> = {
  Scheduled: { text: "Scheduled", kind: "info" },
  InProgress: { text: "In progress", kind: "info" },
  Completed: { text: "Completed", kind: "good" },
  Cancelled: { text: "Cancelled", kind: "bad" },
  NoShow: { text: "Missed", kind: "warn" },
  Unknown: { text: "—", kind: "neutral" },
};

const REASONS = ["Patient asked to reschedule", "I am unavailable", "Illness", "Emergency"];

/** Psychologist calendar: month view, the selected day's sessions, booking, editing and cancelling. */
export default function PsychCalendarScreen() {
  const navigation = useNavigation<NavProps>();
  const todayKey = localDateKey();

  const [sessions, setSessions] = useState<Session[]>([]);
  const [selected, setSelected] = useState<string>(todayKey);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [cancelFor, setCancelFor] = useState<Session | null>(null);
  const [reason, setReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(false);
      const res = await API.get("/Appointment/GetPsychologistAppointments");
      const list: any[] = Array.isArray(res.data) ? res.data : [];
      setSessions(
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
              status: normalizeStatus(a.status ?? a.Status),
            } as Session;
          })
          .filter((x) => !isNaN(x.start.getTime()))
          .sort((a, b) => a.start.getTime() - b.start.getTime())
      );
    } catch (e: any) {
      console.log("calendar error:", e?.response?.status);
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

  // dot per day: teal = something still to happen, grey = only past/cancelled
  const days = useMemo(() => {
    const m: Record<string, boolean> = {};
    const now = Date.now();
    for (const x of sessions) {
      const upcoming = x.status === "Scheduled" && x.start.getTime() >= now;
      m[x.dateKey] = (m[x.dateKey] ?? false) || upcoming;
    }
    return m;
  }, [sessions]);

  const daySessions = sessions.filter((x) => x.dateKey === selected);
  const activeCount = daySessions.filter((x) => x.status !== "Cancelled").length;
  const isPastDay = selected < todayKey;

  const openDetails = (x: Session) => navigation.navigate("AppointmentDetails", { appointment: x.raw });
  const edit = (x: Session) => navigation.navigate("CreateAppointment", { appointmentId: x.id, date: x.dateKey });
  const book = () => navigation.navigate("CreateAppointment", { date: selected });

  const confirmCancel = async () => {
    if (!cancelFor || !reason.trim()) return;
    setCancelling(true);
    try {
      await API.delete(`/appointment/CancelAppointment/${cancelFor.id}`, { data: { reason: reason.trim() } });
      setCancelFor(null);
      setReason("");
      await load();
    } catch {
      Alert.alert("Couldn't cancel", "Please try again.");
    } finally {
      setCancelling(false);
    }
  };

  const dayTitle = friendlyDay(selected);
  const dateLabel = dateFromKey(selected).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  let body: React.ReactNode;
  if (loading) body = <LoadingView message="Loading your calendar…" />;
  else if (error && sessions.length === 0)
    body = (
      <EmptyState
        message="We couldn't load your calendar."
        actionLabel="Retry"
        onAction={() => {
          setLoading(true);
          load();
        }}
      />
    );
  else
    body = (
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
      >
        <MonthCalendar days={days} selected={selected} onSelect={setSelected} />

        <View style={styles.dayHead}>
          <View style={{ flex: 1 }}>
            <Text style={styles.dayTitle}>{dayTitle === dateLabel ? dateLabel : `${dayTitle} · ${dateLabel}`}</Text>
            <Text style={styles.dayCount}>
              {activeCount === 0 ? "No sessions" : `${activeCount} ${activeCount === 1 ? "session" : "sessions"}`}
            </Text>
          </View>
          {selected !== todayKey && (
            <TouchableOpacity onPress={() => setSelected(todayKey)} hitSlop={8}>
              <Text style={styles.link}>Today</Text>
            </TouchableOpacity>
          )}
        </View>

        {daySessions.length === 0 ? (
          <Card style={styles.empty}>
            <Ionicons name="calendar-clear-outline" size={s(22)} color={colors.brand} />
            <Text style={styles.emptyText}>{isPastDay ? "Nothing happened on this day." : "Nothing booked yet."}</Text>
          </Card>
        ) : (
          daySessions.map((x) => {
            const badge = BADGE[x.status];
            const canChange = x.status === "Scheduled" && x.start.getTime() > Date.now();
            return (
              <Card key={x.id} style={[styles.session, x.status === "Cancelled" && styles.dim]} onPress={() => openDetails(x)}>
                <View style={styles.sessionTop}>
                  <Text style={styles.time}>{clockTime(x.start)}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.patient} numberOfLines={1}>
                      {x.patientName}
                    </Text>
                    <Text style={styles.type}>{x.type.charAt(0).toUpperCase() + x.type.slice(1)} session</Text>
                  </View>
                  <Badge text={badge.text} kind={badge.kind} />
                </View>
                {canChange && (
                  <View style={styles.actions}>
                    <TouchableOpacity style={styles.actionBtn} onPress={() => edit(x)}>
                      <Ionicons name="create-outline" size={s(15)} color={colors.brand} />
                      <Text style={styles.actionText}>Reschedule</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.actionDanger]}
                      onPress={() => {
                        setReason("");
                        setCancelFor(x);
                      }}
                    >
                      <Ionicons name="close-circle-outline" size={s(15)} color={colors.dangerStrong} />
                      <Text style={[styles.actionText, { color: colors.dangerStrong }]}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </Card>
            );
          })
        )}

        {!isPastDay && (
          <TouchableOpacity style={styles.book} onPress={book} activeOpacity={0.85}>
            <Ionicons name="add" size={s(20)} color="#fff" />
            <Text style={styles.bookText}>New session {selected === todayKey ? "today" : `on ${dateFromKey(selected).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`}</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader
        title="Calendar"
        leftAction={{ type: "back", onPress: () => navigation.goBack() }}
        right={
          <TouchableOpacity onPress={() => navigation.navigate("AppointmentList")} hitSlop={10}>
            <Text style={styles.link}>List</Text>
          </TouchableOpacity>
        }
      />
      {body}

      {/* Cancel with a reason (the patient is notified with it) */}
      <Modal visible={!!cancelFor} transparent animationType="fade" onRequestClose={() => setCancelFor(null)}>
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Cancel this session?</Text>
            {cancelFor && (
              <Text style={styles.dialogText}>
                {cancelFor.patientName} · {friendlyDay(cancelFor.dateKey)} at {clockTime(cancelFor.start)}. The patient will be notified with
                the reason.
              </Text>
            )}
            <View style={styles.reasons}>
              {REASONS.map((r) => (
                <TouchableOpacity key={r} style={[styles.reason, reason === r && styles.reasonOn]} onPress={() => setReason(r)}>
                  <Text style={[styles.reasonText, reason === r && styles.reasonTextOn]}>{r}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="Or write a reason"
              placeholderTextColor={colors.subtle}
              style={styles.input}
              multiline
              maxLength={300}
            />
            <View style={styles.dialogActions}>
              <TouchableOpacity onPress={() => setCancelFor(null)} style={styles.dialogBtn}>
                <Text style={styles.dialogKeep}>Keep it</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={confirmCancel}
                disabled={!reason.trim() || cancelling}
                style={[styles.dialogBtn, styles.dialogDanger, (!reason.trim() || cancelling) && { opacity: 0.5 }]}
              >
                <Text style={styles.dialogDangerText}>{cancelling ? "Cancelling…" : "Cancel session"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },
  link: { fontSize: font.small, fontWeight: weight.heavy, color: colors.brandAccent },

  dayHead: { flexDirection: "row", alignItems: "center", marginTop: vs(18), marginBottom: vs(10) },
  dayTitle: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  dayCount: { marginTop: 2, fontSize: font.small, color: colors.muted },

  empty: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  emptyText: { flex: 1, fontSize: font.body, color: colors.inkSoft },

  session: { marginBottom: vs(10), padding: s(14) },
  dim: { opacity: 0.55 },
  sessionTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  time: { width: s(54), fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  patient: { fontSize: font.body + 1, fontWeight: weight.heavy, color: colors.ink },
  type: { marginTop: 2, fontSize: font.small, color: colors.muted },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: vs(12), paddingTop: vs(10), borderTopWidth: 1, borderTopColor: colors.border },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: vs(8),
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
  },
  actionDanger: { backgroundColor: colors.dangerSoft },
  actionText: { fontSize: font.small, fontWeight: weight.bold, color: colors.brand },

  book: {
    marginTop: vs(14),
    height: vs(50),
    borderRadius: radius.lg,
    backgroundColor: colors.brand,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  bookText: { color: "#fff", fontSize: font.body, fontWeight: weight.bold },

  overlay: { flex: 1, backgroundColor: "rgba(17,24,39,0.45)", justifyContent: "center", padding: spacing.xl },
  dialog: { backgroundColor: colors.surface, borderRadius: radius.lg + 4, padding: spacing.lg },
  dialogTitle: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  dialogText: { marginTop: 6, fontSize: font.small, lineHeight: s(19), color: colors.inkSoft },
  reasons: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: vs(14) },
  reason: { borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, paddingHorizontal: s(10), paddingVertical: vs(6) },
  reasonOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  reasonText: { fontSize: font.small, color: colors.inkSoft, fontWeight: weight.semibold },
  reasonTextOn: { color: "#fff" },
  input: {
    marginTop: vs(12),
    minHeight: vs(64),
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSunken,
    padding: spacing.md,
    fontSize: font.body,
    color: colors.ink,
    textAlignVertical: "top",
  },
  dialogActions: { flexDirection: "row", justifyContent: "flex-end", gap: spacing.sm, marginTop: vs(16) },
  dialogBtn: { paddingHorizontal: s(16), paddingVertical: vs(9), borderRadius: radius.pill },
  dialogKeep: { fontSize: font.body, fontWeight: weight.bold, color: colors.muted },
  dialogDanger: { backgroundColor: colors.dangerStrong },
  dialogDangerText: { fontSize: font.body, fontWeight: weight.bold, color: "#fff" },
});
