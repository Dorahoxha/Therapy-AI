import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { ScreenHeader } from "components/ui";
import NoteEditor from "components/notes/NoteEditor";
import { useKeyboardOverlap } from "hooks/useKeyboardOverlap";
import { createNote, errorText } from "api/notes";
import { PsychologistStackParams } from "navigation/types/navigation";
import { colors, font, radius, spacing, weight } from "styles/theme";

type Props = NativeStackScreenProps<PsychologistStackParams, "AddNote">;

/** Write a note for a session (or a general note about the patient). Saved as a draft that can be locked later. */
export default function AddNoteScreen({ route, navigation }: Props) {
  const { patientId, appointmentId, patientName } = route.params;
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const { ref, overlap } = useKeyboardOverlap();

  const canSave = content.trim().length > 0 && !saving;

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      await createNote(patientId, content.trim(), appointmentId);
      navigation.goBack();
    } catch (e) {
      Alert.alert("Couldn't save the note", errorText(e));
    } finally {
      setSaving(false);
    }
  };

  const close = () => {
    if (!content.trim()) return navigation.goBack();
    Alert.alert("Discard this note?", "What you wrote will be lost.", [
      { text: "Keep writing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: () => navigation.goBack() },
    ]);
  };

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader
        title="New note"
        leftAction={{ type: "close", onPress: close }}
        right={
          <TouchableOpacity onPress={save} disabled={!canSave} hitSlop={10}>
            <Text style={[styles.save, !canSave && styles.saveOff]}>{saving ? "Saving…" : "Save"}</Text>
          </TouchableOpacity>
        }
      />
      <View ref={ref} style={{ flex: 1, paddingBottom: overlap }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.context}>
            <Ionicons name={appointmentId ? "calendar-outline" : "person-outline"} size={s(16)} color={colors.brand} />
            <Text style={styles.contextText}>
              {appointmentId ? "Note for this session" : "General note"}
              {patientName ? ` · ${patientName}` : ""}
            </Text>
          </View>

          <NoteEditor value={content} onChange={setContent} />

          <View style={styles.privacy}>
            <Ionicons name="lock-closed-outline" size={s(15)} color={colors.muted} />
            <Text style={styles.privacyText}>
              Only you can read your notes; the patient never sees them. The note is saved as a draft: you can edit it until you lock it.
            </Text>
          </View>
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
  context: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: s(10),
    paddingVertical: vs(5),
    borderRadius: radius.pill,
    backgroundColor: colors.brandSoft,
    marginBottom: vs(12),
  },
  contextText: { fontSize: font.small, fontWeight: weight.bold, color: colors.brand },
  privacy: { flexDirection: "row", gap: spacing.sm, marginTop: vs(16) },
  privacyText: { flex: 1, fontSize: font.small, lineHeight: s(18), color: colors.muted },
});
