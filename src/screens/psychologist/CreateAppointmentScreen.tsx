import React, { useEffect, useMemo, useState } from "react";
import { Alert, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import API from "api/axios";
import { PsychologistStackParams } from "navigation/types/navigation";
import { dateFromKey, friendlyDay, localDateKey } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

type Props = NativeStackScreenProps<PsychologistStackParams, "CreateAppointment">;
type Patient = { id: number; name: string };

const RECOMMENDED_MINUTES = 50; // suggested length; the psychologist can choose another
const LENGTHS = [30, 45, 50, 60, 90];
const QUICK_TIMES = ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

const pad = (n: number) => String(n).padStart(2, "0");
/** Local wall-clock time as the API stores it: "2026-12-29T14:30:00" (no time zone). */
const toApiTime = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;

const initialsOf = (name: string) => {
  const p = name.trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] ?? "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
};

/** Book a new session (choose patient, day, time) or move an existing one to another day / time. */
export default function CreateAppointmentScreen({ route, navigation }: Props) {
  const { date, appointmentId } = route.params ?? {};
  const isEdit = !!appointmentId;

  const [patients, setPatients] = useState<Patient[]>([]);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [search, setSearch] = useState("");
  const [day, setDay] = useState<string>(date && date >= localDateKey() ? date : localDateKey());
  const [time, setTime] = useState("09:00");
  const [minutes, setMinutes] = useState(RECOMMENDED_MINUTES);
  const [picker, setPicker] = useState<"date" | "time" | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        if (isEdit) {
          const res = await API.get(`/appointment/GetAppointmentForEdit/${appointmentId}`);
          const start = new Date(res.data.startTime);
          setPatient({ id: res.data.patientId, name: res.data.patientName });
          setDay(localDateKey(start) < localDateKey() ? localDateKey() : localDateKey(start));
          setTime(`${pad(start.getHours())}:${pad(start.getMinutes())}`);
          if (res.data.endTime) {
            const len = Math.round((new Date(res.data.endTime).getTime() - start.getTime()) / 60000);
            if (len >= 15 && len <= 180) setMinutes(len);
          }
        } else {
          const res = await API.get("/patients/my-patients");
          const raw: any[] = Array.isArray(res.data) ? res.data : [];
          setPatients(
            raw
              .map((p) => ({ id: p.id ?? p.patientId, name: p.name ?? p.fullName ?? "" }))
              .sort((a, b) => a.name.localeCompare(b.name))
          );
        }
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [isEdit, appointmentId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? patients.filter((p) => p.name.toLowerCase().includes(q)) : patients;
  }, [patients, search]);

  const start = useMemo(() => {
    const [h, m] = time.split(":").map(Number);
    const d = dateFromKey(day);
    d.setHours(h, m, 0, 0);
    return d;
  }, [day, time]);
  const end = new Date(start.getTime() + minutes * 60000);
  const inPast = start.getTime() < Date.now();
  const canSave = !!patient && !inPast && !saving;

  const save = async () => {
    if (!patient) return Alert.alert("Choose a patient", "Select who the session is with.");
    if (inPast) return Alert.alert("Time has passed", "Choose a time in the future.");
    setSaving(true);
    try {
      const startTime = toApiTime(start);
      if (isEdit) await API.put(`/appointment/UpdateAppointment/${appointmentId}`, { newStartTime: startTime, durationMinutes: minutes });
      else await API.post("/appointment/CreateAppointment", { patientId: patient.id, startTime, durationMinutes: minutes });
      navigation.goBack();
    } catch (err: any) {
      const msg = typeof err?.response?.data === "string" ? err.response.data : "This time is not available. Try another one.";
      Alert.alert(isEdit ? "Couldn't move the session" : "Couldn't book the session", msg);
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <ScreenHeader
      title={isEdit ? "Reschedule" : "New session"}
      leftAction={{ type: "close", onPress: () => navigation.goBack() }}
      right={
        <TouchableOpacity onPress={save} disabled={!canSave} hitSlop={10}>
          <Text style={[styles.save, !canSave && styles.saveOff]}>{saving ? "Saving…" : isEdit ? "Save" : "Book"}</Text>
        </TouchableOpacity>
      }
    />
  );

  if (loading || error)
    return (
      <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
        {header}
        {loading ? (
          <LoadingView />
        ) : (
          <EmptyState message={isEdit ? "We couldn't load this session." : "We couldn't load your patients."} actionLabel="Back" onAction={() => navigation.goBack()} />
        )}
      </AppSaveView>
    );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      {header}
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* ---------- patient ---------- */}
        <Text style={styles.section}>Patient</Text>
        {isEdit || patient ? (
          <Card style={styles.chosen}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initialsOf(patient?.name ?? "")}</Text>
            </View>
            <Text style={styles.chosenName}>{patient?.name}</Text>
            {!isEdit && (
              <TouchableOpacity onPress={() => setPatient(null)} hitSlop={8}>
                <Text style={styles.link}>Change</Text>
              </TouchableOpacity>
            )}
          </Card>
        ) : (
          <Card style={{ paddingVertical: spacing.sm }}>
            <View style={styles.searchWrap}>
              <Ionicons name="search" size={s(16)} color={colors.subtle} />
              <TextInput value={search} onChangeText={setSearch} placeholder="Search your patients" placeholderTextColor={colors.subtle} style={styles.search} />
            </View>
            {filtered.length === 0 ? (
              <Text style={styles.empty}>
                {patients.length === 0 ? "No patients yet. Add one by email in the Patients list first." : "No patient matches."}
              </Text>
            ) : (
              filtered.slice(0, 30).map((p) => (
                <TouchableOpacity key={p.id} style={styles.patientRow} onPress={() => setPatient(p)}>
                  <View style={styles.avatarSmall}>
                    <Text style={styles.avatarSmallText}>{initialsOf(p.name)}</Text>
                  </View>
                  <Text style={styles.patientName}>{p.name}</Text>
                  <Ionicons name="chevron-forward" size={s(16)} color={colors.subtle} />
                </TouchableOpacity>
              ))
            )}
          </Card>
        )}

        {/* ---------- when ---------- */}
        <Text style={styles.section}>When</Text>
        <Card style={styles.whenCard}>
          <TouchableOpacity style={styles.whenRow} onPress={() => setPicker("date")}>
            <Ionicons name="calendar-outline" size={s(20)} color={colors.brand} />
            <View style={{ flex: 1 }}>
              <Text style={styles.whenLabel}>Day</Text>
              <Text style={styles.whenValue}>
                {friendlyDay(day)}
                {friendlyDay(day) === "Today" || friendlyDay(day) === "Tomorrow"
                  ? ` · ${dateFromKey(day).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`
                  : ""}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={s(16)} color={colors.subtle} />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.whenRow} onPress={() => setPicker("time")}>
            <Ionicons name="time-outline" size={s(20)} color={colors.brand} />
            <View style={{ flex: 1 }}>
              <Text style={styles.whenLabel}>Time</Text>
              <Text style={styles.whenValue}>
                {time} – {pad(end.getHours())}:{pad(end.getMinutes())}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={s(16)} color={colors.subtle} />
          </TouchableOpacity>
        </Card>

        <View style={styles.quick}>
          {QUICK_TIMES.map((t) => (
            <TouchableOpacity key={t} style={[styles.quickBtn, time === t && styles.quickOn]} onPress={() => setTime(t)}>
              <Text style={[styles.quickText, time === t && styles.quickTextOn]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ---------- length ---------- */}
        <Text style={styles.section}>Length</Text>
        <View style={styles.lengths}>
          {(LENGTHS.includes(minutes) ? LENGTHS : [...LENGTHS, minutes].sort((a, b) => a - b)).map((m) => {
            const on = minutes === m;
            return (
              <TouchableOpacity key={m} style={[styles.length, on && styles.lengthOn]} onPress={() => setMinutes(m)}>
                <Text style={[styles.lengthText, on && styles.lengthTextOn]}>{m} min</Text>
                {m === RECOMMENDED_MINUTES && <Text style={[styles.recommended, on && styles.lengthTextOn]}>recommended</Text>}
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.note, inPast && styles.noteBad]}>
          {inPast
            ? "This time has already passed. Choose a later time."
            : "The length is a plan: when the session starts, a stopwatch shows the real time. The patient gets a notification."}
        </Text>

        <TouchableOpacity style={[styles.primary, !canSave && { opacity: 0.5 }]} onPress={save} disabled={!canSave} activeOpacity={0.85}>
          <Ionicons name={isEdit ? "checkmark" : "calendar"} size={s(18)} color="#fff" />
          <Text style={styles.primaryText}>{saving ? "Saving…" : isEdit ? "Save new time" : "Book session"}</Text>
        </TouchableOpacity>
      </ScrollView>

      {picker && (
        <DateTimePicker
          value={picker === "date" ? dateFromKey(day) : start}
          mode={picker}
          is24Hour
          minimumDate={picker === "date" ? new Date() : undefined}
          minuteInterval={Platform.OS === "ios" ? 5 : undefined}
          onChange={(_, d) => {
            setPicker(null);
            if (!d) return;
            if (picker === "date") setDay(localDateKey(d));
            else setTime(`${pad(d.getHours())}:${pad(d.getMinutes())}`);
          }}
        />
      )}
    </AppSaveView>
  );
}

const AVATAR = s(40);

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },
  save: { fontSize: font.body, fontWeight: weight.heavy, color: colors.brand },
  saveOff: { color: colors.subtle },
  section: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginTop: vs(14), marginBottom: vs(8) },
  link: { fontSize: font.small, fontWeight: weight.heavy, color: colors.brandAccent },

  chosen: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  avatar: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: font.body, fontWeight: weight.heavy, color: colors.brand },
  chosenName: { flex: 1, fontSize: font.body + 1, fontWeight: weight.heavy, color: colors.ink },

  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    height: s(40),
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSunken,
    marginBottom: vs(6),
  },
  search: { flex: 1, fontSize: font.body, color: colors.ink, paddingVertical: 0 },
  patientRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: vs(9) },
  avatarSmall: { width: s(32), height: s(32), borderRadius: s(16), backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  avatarSmallText: { fontSize: font.small, fontWeight: weight.heavy, color: colors.brand },
  patientName: { flex: 1, fontSize: font.body, color: colors.ink, fontWeight: weight.semibold },
  empty: { fontSize: font.body, color: colors.muted, paddingVertical: vs(10), textAlign: "center" },

  whenCard: { paddingVertical: 0, paddingHorizontal: spacing.md },
  whenRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: vs(12) },
  whenLabel: { fontSize: font.caption, color: colors.muted },
  whenValue: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink, marginTop: 1 },
  divider: { height: 1, backgroundColor: colors.border },

  quick: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: vs(12) },
  quickBtn: { paddingHorizontal: s(12), paddingVertical: vs(7), borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  quickOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  quickText: { fontSize: font.small, fontWeight: weight.bold, color: colors.inkSoft },
  quickTextOn: { color: "#fff" },

  lengths: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  length: {
    minWidth: s(64),
    alignItems: "center",
    paddingHorizontal: s(12),
    paddingVertical: vs(8),
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  lengthOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  lengthText: { fontSize: font.body, fontWeight: weight.bold, color: colors.ink },
  lengthTextOn: { color: "#fff" },
  recommended: { fontSize: s(10), fontWeight: weight.bold, color: colors.brandAccent, marginTop: 1 },
  note: { marginTop: vs(14), fontSize: font.small, color: colors.muted },
  noteBad: { color: colors.dangerStrong, fontWeight: weight.bold },
  primary: {
    marginTop: vs(18),
    height: vs(50),
    borderRadius: radius.lg,
    backgroundColor: colors.brand,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  primaryText: { color: "#fff", fontSize: font.body, fontWeight: weight.bold },
});
