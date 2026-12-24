import React, { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { EmptyState, LoadingView, ScreenHeader } from "components/ui";
import NoteEditor from "components/notes/NoteEditor";
import { useKeyboardOverlap } from "hooks/useKeyboardOverlap";
import { deleteNote, errorText, getPatientNotes, lockNote, SessionNote, updateNote } from "api/notes";
import { PsychologistStackParams } from "navigation/types/navigation";
import { clockTime, friendlyDay, localDateKey, parseServerTime } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

type Props = NativeStackScreenProps<PsychologistStackParams, "EditNote">;

/** Read, edit, lock or delete one note. A locked note is final and read-only. */
export default function EditNoteScreen({ route, navigation }: Props) {
  const { noteId, patientId } = route.params;

  const [note, setNote] = useState<SessionNote | null>(null);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<"save" | "lock" | "delete" | null>(null);
  const { ref, overlap } = useKeyboardOverlap();

  useEffect(() => {
    (async () => {
      try {
        const list = await getPatientNotes(patientId);
        const found = list.find((n) => n.id === noteId) ?? null;
        setNote(found);
        setContent(found?.content ?? "");
      } catch {
        setNote(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [noteId, patientId]);

  const locked = note?.isLocked === true;
  const dirty = !!note && content.trim() !== note.content.trim();
  const canSave = dirty && content.trim().length > 0 && !busy && !locked;

  const save = async (thenLock = false) => {
    if (!note) return;
    setBusy(thenLock ? "lock" : "save");
    try {
      if (dirty) await updateNote(note.id, content.trim());
      if (thenLock) await lockNote(note.id);
      navigation.goBack();
    } catch (e) {
      Alert.alert("Couldn't save the note", errorText(e));
    } finally {
      setBusy(null);
    }
  };

  const confirmLock = () =>
    Alert.alert("Lock this note?", "A locked note becomes the final record of the session and can no longer be edited or deleted.", [
      { text: "Cancel", style: "cancel" },
      { text: "Lock note", onPress: () => save(true) },
    ]);

  const confirmDelete = () =>
    Alert.alert("Delete this note?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          if (!note) return;
          setBusy("delete");
          try {
            await deleteNote(note.id);
            navigation.goBack();
          } catch (e) {
            Alert.alert("Couldn't delete the note", errorText(e, "A note of a completed session cannot be deleted."));
          } finally {
            setBusy(null);
          }
        },
      },
    ]);

  const close = () => {
    if (!dirty) return navigation.goBack();
    Alert.alert("Discard your changes?", undefined, [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: () => navigation.goBack() },
    ]);
  };

  const header = (
    <ScreenHeader
      title={locked ? "Note" : "Edit note"}
      leftAction={{ type: locked ? "back" : "close", onPress: close }}
      right={
        locked ? undefined : (
          <TouchableOpacity onPress={() => save(false)} disabled={!canSave} hitSlop={10}>
            <Text style={[styles.save, !canSave && styles.saveOff]}>{busy === "save" ? "Saving…" : "Save"}</Text>
          </TouchableOpacity>
        )
      }
    />
  );

  if (loading || !note)
    return (
      <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
        {header}
        {loading ? <LoadingView /> : <EmptyState message="This note could not be found." actionLabel="Back" onAction={() => navigation.goBack()} />}
      </AppSaveView>
    );

  const created = parseServerTime(note.createdAt);
  const updated = note.updatedAt ? parseServerTime(note.updatedAt) : null;

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      {header}
      <View ref={ref} style={{ flex: 1, paddingBottom: overlap }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={[styles.state, locked ? styles.stateLocked : styles.stateDraft]}>
            <Ionicons name={locked ? "lock-closed" : "create-outline"} size={s(15)} color={locked ? colors.inkSoft : colors.brand} />
            <Text style={[styles.stateText, { color: locked ? colors.inkSoft : colors.brand }]}>
              {locked ? "Locked · final record" : "Draft · can be edited"}
            </Text>
          </View>
          <Text style={styles.dates}>
            Written {friendlyDay(localDateKey(created))} at {clockTime(created)}
            {updated ? ` · last edited ${friendlyDay(localDateKey(updated)).toLowerCase()} at ${clockTime(updated)}` : ""}
          </Text>

          <NoteEditor value={content} onChange={setContent} editable={!locked} />

          {!locked && (
            <View style={styles.actions}>
              <TouchableOpacity style={styles.lock} onPress={confirmLock} disabled={!!busy || !content.trim()}>
                <Ionicons name="lock-closed-outline" size={s(18)} color="#fff" />
                <Text style={styles.lockText}>{busy === "lock" ? "Locking…" : dirty ? "Save and lock" : "Lock note"}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.delete} onPress={confirmDelete} disabled={!!busy}>
                <Ionicons name="trash-outline" size={s(16)} color={colors.dangerStrong} />
                <Text style={styles.deleteText}>{busy === "delete" ? "Deleting…" : "Delete note"}</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },
  save: { fontSize: font.body, fontWeight: weight.heavy, color: colors.brand },
  saveOff: { color: colors.subtle },
  state: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: s(10),
    paddingVertical: vs(5),
    borderRadius: radius.pill,
  },
  stateDraft: { backgroundColor: colors.brandSoft },
  stateLocked: { backgroundColor: colors.surfaceSunken },
  stateText: { fontSize: font.small, fontWeight: weight.bold },
  dates: { marginTop: vs(8), marginBottom: vs(12), fontSize: font.caption, color: colors.muted },
  actions: { marginTop: vs(20), gap: vs(8) },
  lock: {
    height: vs(48),
    borderRadius: radius.lg,
    backgroundColor: colors.brand,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  lockText: { color: "#fff", fontSize: font.body, fontWeight: weight.bold },
  delete: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: vs(10) },
  deleteText: { color: colors.dangerStrong, fontSize: font.body, fontWeight: weight.bold },
});
