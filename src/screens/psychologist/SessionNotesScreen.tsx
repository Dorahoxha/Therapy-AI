import React, { useCallback, useMemo, useState } from "react";
import { RefreshControl, SectionList, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Badge, Card, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import API from "api/axios";
import { getPatientNotes, SessionNote } from "api/notes";
import { PsychologistStackParams } from "navigation/types/navigation";
import { clockTime, friendlyDay, localDateKey, parseServerTime } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

type Props = NativeStackScreenProps<PsychologistStackParams, "SessionNotes">;

type Session = { id: number; start: Date };

/**
 * All the notes the psychologist wrote about one patient, newest first, grouped by the session they belong to.
 * General notes (not tied to a session) have their own group.
 */
export default function SessionNotesScreen({ route, navigation }: Props) {
  const { patientId, patientName } = route.params;

  const [notes, setNotes] = useState<SessionNote[]>([]);
  const [sessions, setSessions] = useState<Map<number, Session>>(new Map());
  const [name, setName] = useState(patientName ?? "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Set<number>>(new Set());

  const load = useCallback(async () => {
    const [n, appts, details] = await Promise.allSettled([
      getPatientNotes(patientId),
      API.get("/Appointment/GetPsychologistAppointments"),
      patientName ? Promise.resolve(null) : API.get(`/patients/${patientId}`),
    ]);
    if (n.status === "fulfilled") {
      setNotes(n.value);
      setError(false);
    } else setError(true);

    if (appts.status === "fulfilled" && Array.isArray(appts.value.data)) {
      const m = new Map<number, Session>();
      appts.value.data
        .filter((a: any) => (a.patientId ?? a.PatientId) === patientId)
        .forEach((a: any) => m.set(a.id ?? a.Id, { id: a.id ?? a.Id, start: new Date(a.startTime ?? a.StartTime) }));
      setSessions(m);
    }
    if (details.status === "fulfilled" && details.value) setName((details.value as any).data?.fullName ?? "");
    setLoading(false);
  }, [patientId, patientName]);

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

  const sections = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = notes
      .filter((n) => !q || n.content.toLowerCase().includes(q))
      .sort((a, b) => parseServerTime(b.createdAt).getTime() - parseServerTime(a.createdAt).getTime());

    const groups = new Map<string, { title: string; order: number; data: SessionNote[] }>();
    for (const n of list) {
      const session = n.appointmentId ? sessions.get(n.appointmentId) : undefined;
      const key = n.appointmentId ? `s-${n.appointmentId}` : "general";
      const title = session
        ? `Session · ${friendlyDay(localDateKey(session.start))}, ${clockTime(session.start)}`
        : n.appointmentId
          ? "Session"
          : "General notes";
      const order = session ? session.start.getTime() : n.appointmentId ? 0 : -1;
      if (!groups.has(key)) groups.set(key, { title, order, data: [] });
      groups.get(key)!.data.push(n);
    }
    return [...groups.values()].sort((a, b) => b.order - a.order);
  }, [notes, sessions, search]);

  const drafts = notes.filter((n) => !n.isLocked).length;

  const toggle = (id: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const renderNote = ({ item }: { item: SessionNote }) => {
    const created = parseServerTime(item.createdAt);
    const expanded = open.has(item.id);
    return (
      <Card style={styles.note} onPress={() => toggle(item.id)}>
        <Text style={styles.noteText} numberOfLines={expanded ? undefined : 4}>
          {item.content}
        </Text>
        <View style={styles.noteMeta}>
          <Text style={styles.noteDate}>
            {friendlyDay(localDateKey(created))} · {clockTime(created)}
            {item.updatedAt ? " · edited" : ""}
          </Text>
          <Badge text={item.isLocked ? "Locked" : "Draft"} kind={item.isLocked ? "neutral" : "info"} />
          <TouchableOpacity
            onPress={() => navigation.navigate("EditNote", { noteId: item.id, patientId, appointmentId: item.appointmentId })}
            hitSlop={8}
            accessibilityLabel={item.isLocked ? "Open note" : "Edit note"}
          >
            <Ionicons name={item.isLocked ? "eye-outline" : "create-outline"} size={s(18)} color={colors.brand} />
          </TouchableOpacity>
        </View>
      </Card>
    );
  };

  let body: React.ReactNode;
  if (loading) body = <LoadingView message="Loading notes…" />;
  else if (error && notes.length === 0)
    body = (
      <EmptyState
        message="We couldn't load the notes."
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
        keyExtractor={(n) => String(n.id)}
        renderItem={renderNote}
        renderSectionHeader={({ section }) => <Text style={styles.group}>{section.title}</Text>}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        ListHeaderComponent={
          notes.length > 0 ? (
            <Text style={styles.summary}>
              {notes.length} {notes.length === 1 ? "note" : "notes"}
              {drafts ? ` · ${drafts} ${drafts === 1 ? "draft" : "drafts"} not locked yet` : ""}
            </Text>
          ) : null
        }
        ListEmptyComponent={
          search.trim() ? (
            <Text style={styles.empty}>No notes contain “{search.trim()}”.</Text>
          ) : (
            <View style={styles.emptyBox}>
              <Ionicons name="document-text-outline" size={s(44)} color={colors.borderStrong} />
              <Text style={styles.emptyTitle}>No notes yet</Text>
              <Text style={styles.emptyText}>
                Write notes from a session (Session → Add a note) or a general note here. Only you can read your notes.
              </Text>
            </View>
          )
        }
      />
    );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader
        title="Notes"
        leftAction={{ type: "back", onPress: () => navigation.goBack() }}
        right={
          <TouchableOpacity onPress={() => navigation.navigate("AddNote", { patientId, patientName: name })} hitSlop={10} accessibilityLabel="New note">
            <Ionicons name="add-circle-outline" size={s(23)} color={colors.brand} />
          </TouchableOpacity>
        }
      />
      <View style={styles.top}>
        {!!name && <Text style={styles.patient}>{name}</Text>}
        {notes.length > 0 && (
          <View style={styles.searchWrap}>
            <Ionicons name="search" size={s(16)} color={colors.subtle} />
            <TextInput value={search} onChangeText={setSearch} placeholder="Search in notes" placeholderTextColor={colors.subtle} style={styles.search} />
          </View>
        )}
      </View>
      {body}
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  top: { paddingHorizontal: spacing.lg, paddingTop: vs(12) },
  patient: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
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
  list: { padding: spacing.lg, paddingBottom: vs(40), flexGrow: 1 },
  summary: { fontSize: font.small, color: colors.muted, fontWeight: weight.semibold },
  group: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginTop: vs(14), marginBottom: vs(8) },
  note: { marginBottom: vs(8), padding: s(14) },
  noteText: { fontSize: font.body, lineHeight: s(21), color: colors.ink },
  noteMeta: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: vs(10) },
  noteDate: { flex: 1, fontSize: font.caption, color: colors.muted },
  empty: { textAlign: "center", color: colors.muted, fontSize: font.body, marginTop: vs(30) },
  emptyBox: { alignItems: "center", paddingVertical: vs(50), paddingHorizontal: spacing.lg },
  emptyTitle: { marginTop: vs(10), fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  emptyText: { marginTop: 6, fontSize: font.body, lineHeight: s(20), color: colors.muted, textAlign: "center" },
});
