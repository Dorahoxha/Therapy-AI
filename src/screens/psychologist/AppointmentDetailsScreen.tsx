import React, { useCallback, useState } from "react";
import { Alert, Modal, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import SessionTimer from "components/calendar/SessionTimer";
import { Badge, Card, ScreenHeader } from "components/ui";
import API from "api/axios";
import { PsychologistStackParams } from "navigation/types/navigation";
import {
  appointmentBadge,
  CHECK_IN_EARLY_MIN,
  NO_SHOW_AFTER_MIN,
  normalizeAppointmentStatus,
} from "utils/appointments";
import { clockTime, friendlyDay, localDateKey, parseServerTime } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

type Props = NativeStackScreenProps<PsychologistStackParams, "AppointmentDetails">;
type Action = "check-in" | "complete" | "no-show";

type Note = { id: number; content: string; createdAt: string; updatedAt?: string | null; isLocked: boolean };

const REASONS = ["Patient asked to reschedule", "I am unavailable", "Illness", "Emergency"];

/** One session for its psychologist: when and with whom, what can be done now, and the notes written for it. */
export default function AppointmentDetailsScreen({ route, navigation }: Props) {
  const [appointment, setAppointment] = useState<any>(route.params.appointment);
  const [notes, setNotes] = useState<Note[]>([]);
  const [notesLoaded, setNotesLoaded] = useState(false);
  const [busy, setBusy] = useState<Action | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const id: number = appointment.id ?? appointment.Id;
  const patientId: number = appointment.patientId ?? appointment.PatientId;

  const load = useCallback(async () => {
    const [details, noteRes] = await Promise.allSettled([
      API.get(`/Appointment/${id}/details`),
      API.get(`/notes/appointment/${id}`),
    ]);
    if (details.status === "fulfilled") setAppointment((prev: any) => ({ ...prev, ...details.value.data }));
    if (noteRes.status === "fulfilled" && Array.isArray(noteRes.value.data)) setNotes(noteRes.value.data);
    setNotesLoaded(true);
  }, [id]);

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

  /* ---------- state of the session ---------- */

  const status = normalizeAppointmentStatus(appointment.status ?? appointment.Status);
  const start = new Date(appointment.startTime ?? appointment.StartTime);
  const end = appointment.endTime ? new Date(appointment.endTime) : new Date(start.getTime() + 50 * 60000);
  const now = Date.now();
  const minutesToStart = Math.round((start.getTime() - now) / 60000);
  const sinceStart = -minutesToStart;
  const plannedMinutes: number =
    appointment.durationMinutes ?? Math.max(15, Math.round((end.getTime() - start.getTime()) / 60000));
  const startedAt = appointment.startedAt ? new Date(appointment.startedAt) : null;
  const endedAt = appointment.endedAt ? new Date(appointment.endedAt) : null;
  const realMinutes = startedAt && endedAt ? Math.max(1, Math.round((endedAt.getTime() - startedAt.getTime()) / 60000)) : null;

  const isScheduled = status === "Scheduled";
  const canStart = isScheduled && minutesToStart <= CHECK_IN_EARLY_MIN && sinceStart < NO_SHOW_AFTER_MIN;
  const canComplete = status === "InProgress" || (isScheduled && sinceStart >= 0);
  const canMissed = isScheduled && sinceStart >= NO_SHOW_AFTER_MIN;
  const canChange = isScheduled && minutesToStart > 0; // reschedule / cancel
  const notesClosed = status === "Cancelled" || status === "NoShow";
  const badge = isScheduled && sinceStart >= NO_SHOW_AFTER_MIN ? { text: "Needs update", kind: "warn" as const } : appointmentBadge(status);
  const patientName: string = appointment.patientName ?? appointment.PatientName ?? "Patient";

  const runAction = async (action: Action) => {
    setBusy(action);
    try {
      await API.put(`/Appointment/${id}/${action}`, {});
      await load();
    } catch (err: any) {
      const msg = typeof err?.response?.data === "string" ? err.response.data : "Please check your connection and try again.";
      Alert.alert("Couldn't update the session", msg);
    } finally {
      setBusy(null);
    }
  };

  const confirm = (action: Action, title: string, text: string) =>
    Alert.alert(title, text, [
      { text: "Cancel", style: "cancel" },
      { text: "Yes", onPress: () => runAction(action) },
    ]);

  const cancelSession = async () => {
    if (!reason.trim()) return;
    setCancelling(true);
    try {
      await API.delete(`/appointment/CancelAppointment/${id}`, { data: { reason: reason.trim() } });
      setCancelOpen(false);
      await load();
    } catch {
      Alert.alert("Couldn't cancel", "Please try again.");
    } finally {
      setCancelling(false);
    }
  };

  const deleteNote = (note: Note) =>
    Alert.alert("Delete this note?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await API.delete(`/notes/${note.id}`);
            setNotes((prev) => prev.filter((n) => n.id !== note.id));
          } catch (e: any) {
            Alert.alert("Couldn't delete", typeof e?.response?.data === "string" ? e.response.data : "Please try again.");
          }
        },
      },
    ]);

  /* ---------- hint for the actions card ---------- */

  let hint = "";
  if (status === "Completed") hint = "This session is completed.";
  else if (status === "NoShow") hint = "The patient did not come to this session.";
  else if (status === "Cancelled") hint = appointment.cancellationReason ? `Cancelled: ${appointment.cancellationReason}` : "This session was cancelled.";
  else if (status === "InProgress") hint = "The session is running. Complete it when you finish.";
  else if (minutesToStart > CHECK_IN_EARLY_MIN)
    hint =
      minutesToStart < 60 * 24
        ? `Starts in ${minutesToStart >= 60 ? `${Math.floor(minutesToStart / 60)} h ${minutesToStart % 60} min` : `${minutesToStart} min`}. You can start it ${CHECK_IN_EARLY_MIN} minutes before.`
        : `You can start the session ${CHECK_IN_EARLY_MIN} minutes before it begins.`;
  else if (canMissed) hint = "This session is over. Mark it as completed or missed.";
  else hint = "The session can start now.";

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader title="Session" leftAction={{ type: "back", onPress: () => navigation.goBack() }} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
      >
        {/* ---------- when / who ---------- */}
        <Card style={styles.hero}>
          <View style={styles.heroTop}>
            <Badge text={badge.text} kind={badge.kind} />
            <Text style={styles.heroDay}>
              {friendlyDay(localDateKey(start))} · {plannedMinutes} min
            </Text>
          </View>
          <Text style={styles.heroTime}>
            {clockTime(start)} – {clockTime(end)}
          </Text>
          <Text style={styles.heroDate}>{start.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</Text>

          <TouchableOpacity style={styles.patient} onPress={() => navigation.navigate("PatientDetails", { patientId })} activeOpacity={0.8}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={s(16)} color={colors.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.patientName}>{patientName}</Text>
              <Text style={styles.patientSub}>{(appointment.type ?? "therapy").replace(/^\w/, (c: string) => c.toUpperCase())} session · open patient</Text>
            </View>
            <Ionicons name="chevron-forward" size={s(16)} color={colors.subtle} />
          </TouchableOpacity>
        </Card>

        {/* ---------- what can be done now ---------- */}
        <Text style={styles.section}>Session</Text>
        <Card>
          <Text style={styles.hint}>{hint}</Text>

          {status === "InProgress" && startedAt && <SessionTimer startedAt={startedAt} plannedMinutes={plannedMinutes} />}

          {status === "Completed" && (
            <View style={styles.lasted}>
              <Ionicons name="stopwatch-outline" size={s(18)} color={colors.brand} />
              <Text style={styles.lastedText}>
                {realMinutes != null
                  ? `Lasted ${realMinutes} min (planned ${plannedMinutes} min)`
                  : `Planned ${plannedMinutes} min · not started with the stopwatch`}
              </Text>
            </View>
          )}

          {canStart && (
            <Primary icon="play" label={busy === "check-in" ? "Starting…" : "Start session"} onPress={() => runAction("check-in")} disabled={!!busy} />
          )}
          {canComplete && (
            <Primary
              icon="checkmark-done"
              label={busy === "complete" ? "Saving…" : "Complete session"}
              onPress={() => confirm("complete", "Complete this session?", "Mark the session with " + patientName + " as completed.")}
              disabled={!!busy}
            />
          )}
          {canMissed && (
            <Primary
              icon="person-remove-outline"
              label={busy === "no-show" ? "Saving…" : "Patient did not come"}
              tone="warn"
              onPress={() => confirm("no-show", "Mark as missed?", patientName + " did not come to this session.")}
              disabled={!!busy}
            />
          )}
          {canChange && (
            <View style={styles.row2}>
              <Secondary icon="create-outline" label="Reschedule" onPress={() => navigation.navigate("CreateAppointment", { appointmentId: id, date: localDateKey(start) })} />
              <Secondary
                icon="close-circle-outline"
                label="Cancel"
                danger
                onPress={() => {
                  setReason("");
                  setCancelOpen(true);
                }}
              />
            </View>
          )}
        </Card>

        {/* ---------- notes ---------- */}
        <View style={styles.notesHead}>
          <Text style={styles.section}>Notes for this session</Text>
          <Text style={styles.link} onPress={() => navigation.navigate("SessionNotes", { patientId, patientName })}>
            All notes
          </Text>
        </View>

        {notesLoaded && notes.length === 0 && <Text style={styles.empty}>No notes yet.</Text>}
        {notes.map((n) => (
          <Card key={n.id} style={styles.note} onPress={() => navigation.navigate("EditNote", { noteId: n.id, patientId, appointmentId: id })}>
            <Text style={styles.noteText}>{n.content}</Text>
            <View style={styles.noteMeta}>
              <Text style={styles.noteDate}>
                {friendlyDay(localDateKey(parseServerTime(n.createdAt)))} · {clockTime(parseServerTime(n.createdAt))}
              </Text>
              <Badge text={n.isLocked ? "Locked" : "Draft"} kind={n.isLocked ? "neutral" : "info"} />
              {!n.isLocked && status !== "Completed" && (
                <TouchableOpacity onPress={() => deleteNote(n)} hitSlop={8} accessibilityLabel="Delete note">
                  <Ionicons name="trash-outline" size={s(16)} color={colors.subtle} />
                </TouchableOpacity>
              )}
            </View>
          </Card>
        ))}

        <TouchableOpacity
          style={[styles.addNote, notesClosed && { opacity: 0.45 }]}
          disabled={notesClosed}
          onPress={() => navigation.navigate("AddNote", { patientId, appointmentId: id, patientName })}
        >
          <Ionicons name="add" size={s(18)} color={colors.brand} />
          <Text style={styles.addNoteText}>{notesClosed ? "No notes for a cancelled or missed session" : "Add a note"}</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Cancel with a reason (the patient is notified) */}
      <Modal visible={cancelOpen} transparent animationType="fade" onRequestClose={() => setCancelOpen(false)}>
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Cancel this session?</Text>
            <Text style={styles.dialogText}>{patientName} will be notified with the reason.</Text>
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
              <TouchableOpacity onPress={() => setCancelOpen(false)} style={styles.dialogBtn}>
                <Text style={styles.dialogKeep}>Keep it</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={cancelSession}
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

/* ---------------- buttons ---------------- */

function Primary({
  icon,
  label,
  onPress,
  disabled,
  tone,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: "warn";
}) {
  return (
    <TouchableOpacity style={[styles.primary, tone === "warn" && styles.primaryWarn, disabled && { opacity: 0.6 }]} onPress={onPress} disabled={disabled} activeOpacity={0.85}>
      <Ionicons name={icon} size={s(18)} color="#fff" />
      <Text style={styles.primaryText}>{label}</Text>
    </TouchableOpacity>
  );
}

function Secondary({ icon, label, onPress, danger }: { icon: React.ComponentProps<typeof Ionicons>["name"]; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <TouchableOpacity style={[styles.secondary, danger && styles.secondaryDanger]} onPress={onPress} activeOpacity={0.85}>
      <Ionicons name={icon} size={s(16)} color={danger ? colors.dangerStrong : colors.brand} />
      <Text style={[styles.secondaryText, danger && { color: colors.dangerStrong }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },

  hero: { padding: s(16) },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heroDay: { fontSize: font.small, fontWeight: weight.bold, color: colors.brandAccent },
  heroTime: { marginTop: vs(12), fontSize: s(28), fontWeight: weight.black, color: colors.brand },
  heroDate: { marginTop: 2, fontSize: font.body, color: colors.inkSoft },
  patient: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: vs(14), paddingTop: vs(12), borderTopWidth: 1, borderTopColor: colors.border },
  avatar: { width: s(36), height: s(36), borderRadius: s(18), backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  patientName: { fontSize: font.body + 1, fontWeight: weight.heavy, color: colors.ink },
  patientSub: { marginTop: 1, fontSize: font.small, color: colors.muted },

  section: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginTop: vs(18), marginBottom: vs(8) },
  lasted: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: vs(10) },
  lastedText: { flex: 1, fontSize: font.body, fontWeight: weight.semibold, color: colors.brand },
  hint: { fontSize: font.body, lineHeight: s(20), color: colors.inkSoft },
  primary: {
    marginTop: vs(12),
    height: vs(46),
    borderRadius: radius.lg,
    backgroundColor: colors.brand,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  primaryWarn: { backgroundColor: "#b45309" },
  primaryText: { color: "#fff", fontSize: font.body, fontWeight: weight.bold },
  row2: { flexDirection: "row", gap: spacing.sm, marginTop: vs(12) },
  secondary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: vs(10),
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
  },
  secondaryDanger: { backgroundColor: colors.dangerSoft },
  secondaryText: { fontSize: font.small, fontWeight: weight.bold, color: colors.brand },

  notesHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  link: { fontSize: font.small, fontWeight: weight.heavy, color: colors.brandAccent, marginTop: vs(10) },
  empty: { fontSize: font.body, color: colors.muted, marginBottom: vs(8) },
  note: { marginBottom: vs(8), padding: s(12) },
  noteText: { fontSize: font.body, lineHeight: s(20), color: colors.ink },
  noteMeta: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: vs(8) },
  noteDate: { flex: 1, fontSize: font.caption, color: colors.muted },
  addNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: vs(6),
    paddingVertical: vs(12),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.brandAccent,
  },
  addNoteText: { fontSize: font.body, fontWeight: weight.bold, color: colors.brand },

  overlay: { flex: 1, backgroundColor: "rgba(17,24,39,0.45)", justifyContent: "center", padding: spacing.xl },
  dialog: { backgroundColor: colors.surface, borderRadius: radius.lg + 4, padding: spacing.lg },
  dialogTitle: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  dialogText: { marginTop: 6, fontSize: font.small, color: colors.inkSoft },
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
