import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, BackHandler, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { EmptyState, LoadingView, ScreenHeader } from "components/ui";
import { useKeyboardOverlap } from "hooks/useKeyboardOverlap";
import { createJournalEntry, deleteJournalEntry, getMyJournalEntry, SaveJournal, updateJournalEntry } from "api/journal";
import { JOURNAL_MOODS, MAX_TAGS, PROMPTS, SUGGESTED_TAGS } from "constants/journal";
import { parseServerTime } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

const EMPTY: SaveJournal = { title: "", content: "", moodEmoji: null, tags: [], isShared: false };

/** Write a new journal entry or edit one. Nothing is shared unless the patient turns sharing on for this entry. */
export default function JournalEntryScreen({ route, navigation }: any) {
  const id: number | undefined = route.params?.id;
  const prefill: string | undefined = route.params?.prompt;
  const isNew = id == null;

  const [form, setForm] = useState<SaveJournal>({ ...EMPTY, title: prefill ?? "" });
  const [original, setOriginal] = useState<SaveJournal>({ ...EMPTY, title: prefill ?? "" });
  const [createdAt, setCreatedAt] = useState<Date>(new Date());
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newTag, setNewTag] = useState("");
  const { ref, overlap } = useKeyboardOverlap();

  // a different prompt for each new entry
  const prompt = useMemo(() => PROMPTS[Math.floor(Math.random() * PROMPTS.length)], []);

  useEffect(() => {
    if (isNew) return;
    (async () => {
      try {
        const e = await getMyJournalEntry(id!);
        const loaded = { title: e.title, content: e.content, moodEmoji: e.moodEmoji, tags: e.tags, isShared: e.isShared };
        setForm(loaded);
        setOriginal(loaded);
        setCreatedAt(parseServerTime(e.createdAt));
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isNew]);

  const dirty = JSON.stringify(form) !== JSON.stringify(original);
  const canSave = form.content.trim().length > 0 && dirty && !saving;

  // Ask before throwing away unsaved writing (header back and Android back button)
  const leaving = useRef(false);
  const leave = () => {
    if (!dirty || leaving.current) return navigation.goBack();
    Alert.alert("Discard this entry?", "Your changes have not been saved.", [
      { text: "Keep writing", style: "cancel" },
      {
        text: "Discard",
        style: "destructive",
        onPress: () => {
          leaving.current = true;
          navigation.goBack();
        },
      },
    ]);
  };
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!dirty || leaving.current) return false;
      leave();
      return true;
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty]);

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    const body: SaveJournal = { ...form, title: form.title?.trim() || null, content: form.content.trim() };
    try {
      if (isNew) await createJournalEntry(body);
      else await updateJournalEntry(id!, body);
      leaving.current = true;
      navigation.goBack();
    } catch (e: any) {
      const msg = typeof e?.response?.data === "string" ? e.response.data : "Please check your connection and try again.";
      Alert.alert("Couldn't save", msg);
    } finally {
      setSaving(false);
    }
  };

  const remove = () =>
    Alert.alert("Delete this entry?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteJournalEntry(id!);
            leaving.current = true;
            navigation.goBack();
          } catch {
            Alert.alert("Couldn't delete", "Please try again.");
          }
        },
      },
    ]);

  const toggleShare = (on: boolean) => {
    if (!on) return setForm((f) => ({ ...f, isShared: false }));
    Alert.alert(
      "Share with your psychologist?",
      "Your psychologist will be able to read this entry. Your other entries stay private. You can stop sharing at any time.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Share", onPress: () => setForm((f) => ({ ...f, isShared: true })) },
      ]
    );
  };

  const toggleTag = (tag: string) =>
    setForm((f) =>
      f.tags.includes(tag)
        ? { ...f, tags: f.tags.filter((t) => t !== tag) }
        : f.tags.length >= MAX_TAGS
          ? f
          : { ...f, tags: [...f.tags, tag] }
    );

  const addCustomTag = () => {
    const tag = newTag.trim().replace(/,/g, "").slice(0, 30);
    if (tag && !form.tags.includes(tag)) toggleTag(tag);
    setNewTag("");
  };

  const header = (
    <ScreenHeader
      title={isNew ? "New entry" : "Entry"}
      leftAction={{ type: "close", onPress: leave }}
      right={
        <TouchableOpacity onPress={save} disabled={!canSave} hitSlop={10}>
          <Text style={[styles.save, !canSave && styles.saveOff]}>{saving ? "Saving…" : "Save"}</Text>
        </TouchableOpacity>
      }
    />
  );

  if (loading || error)
    return (
      <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
        {header}
        {loading ? <LoadingView /> : <EmptyState message="We couldn't open this entry." actionLabel="Back" onAction={() => navigation.goBack()} />}
      </AppSaveView>
    );

  const allTags = [...new Set([...SUGGESTED_TAGS, ...form.tags])];

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      {header}

      <View ref={ref} style={{ flex: 1, paddingBottom: overlap }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={styles.date}>
            {createdAt.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
          </Text>

          {/* Mood */}
          <Text style={styles.label}>How are you feeling?</Text>
          <View style={styles.moods}>
            {JOURNAL_MOODS.map((m) => {
              const on = form.moodEmoji === m;
              return (
                <TouchableOpacity
                  key={m}
                  style={[styles.mood, on && styles.moodOn]}
                  onPress={() => setForm((f) => ({ ...f, moodEmoji: on ? null : m }))}
                  accessibilityState={{ selected: on }}
                >
                  <Text style={styles.moodEmoji}>{m}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Writing */}
          <View style={styles.paper}>
            <TextInput
              value={form.title ?? ""}
              onChangeText={(title) => setForm((f) => ({ ...f, title }))}
              placeholder="Title (optional)"
              placeholderTextColor={colors.subtle}
              style={styles.titleInput}
              maxLength={200}
            />
            <View style={styles.rule} />
            <TextInput
              value={form.content}
              onChangeText={(content) => setForm((f) => ({ ...f, content }))}
              placeholder={prompt}
              placeholderTextColor={colors.subtle}
              style={styles.contentInput}
              multiline
              maxLength={10000}
              autoFocus={isNew}
              textAlignVertical="top"
            />
          </View>

          {/* Tags */}
          <Text style={styles.label}>Tags</Text>
          <View style={styles.tags}>
            {allTags.map((t) => {
              const on = form.tags.includes(t);
              return (
                <TouchableOpacity key={t} style={[styles.tag, on && styles.tagOn]} onPress={() => toggleTag(t)}>
                  <Text style={[styles.tagText, on && styles.tagTextOn]}>#{t}</Text>
                </TouchableOpacity>
              );
            })}
            {form.tags.length < MAX_TAGS && (
              <TextInput
                value={newTag}
                onChangeText={setNewTag}
                onSubmitEditing={addCustomTag}
                onBlur={addCustomTag}
                placeholder="+ own tag"
                placeholderTextColor={colors.subtle}
                style={styles.tagInput}
                maxLength={30}
                returnKeyType="done"
              />
            )}
          </View>

          {/* Sharing */}
          <View style={styles.shareCard}>
            <Ionicons name={form.isShared ? "eye-outline" : "lock-closed-outline"} size={s(20)} color={colors.brand} />
            <View style={{ flex: 1 }}>
              <Text style={styles.shareTitle}>Share with my psychologist</Text>
              <Text style={styles.shareText}>
                {form.isShared ? "Your psychologist can read this entry." : "Private. Only you can read this entry."}
              </Text>
            </View>
            <Switch
              value={form.isShared}
              onValueChange={toggleShare}
              trackColor={{ true: colors.brandAccent, false: colors.borderStrong }}
              thumbColor="#fff"
            />
          </View>

          {!isNew && (
            <TouchableOpacity style={styles.delete} onPress={remove}>
              <Ionicons name="trash-outline" size={s(16)} color={colors.dangerStrong} />
              <Text style={styles.deleteText}>Delete entry</Text>
            </TouchableOpacity>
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
  date: { fontSize: font.small, fontWeight: weight.bold, color: colors.muted },

  label: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginTop: vs(16), marginBottom: vs(8) },
  moods: { flexDirection: "row", justifyContent: "space-between" },
  mood: {
    width: s(52),
    height: s(52),
    borderRadius: s(26),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  moodOn: { backgroundColor: colors.brandSoft, borderColor: colors.brandAccent, borderWidth: 2 },
  moodEmoji: { fontSize: s(26) },

  paper: {
    marginTop: vs(16),
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  titleInput: { fontSize: s(18), fontWeight: weight.heavy, color: colors.ink, paddingVertical: 0 },
  rule: { height: 1, backgroundColor: colors.border, marginVertical: vs(10) },
  contentInput: { minHeight: vs(180), fontSize: font.title - 1, lineHeight: s(23), color: colors.ink, padding: 0 },

  tags: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  tag: {
    borderRadius: radius.pill,
    paddingHorizontal: s(12),
    paddingVertical: vs(6),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tagOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  tagText: { fontSize: font.small, fontWeight: weight.bold, color: colors.inkSoft },
  tagTextOn: { color: "#fff" },
  tagInput: {
    minWidth: s(90),
    borderRadius: radius.pill,
    paddingHorizontal: s(12),
    paddingVertical: vs(5),
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.borderStrong,
    fontSize: font.small,
    color: colors.ink,
  },

  shareCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginTop: vs(20),
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.brandSoft,
  },
  shareTitle: { fontSize: font.body, fontWeight: weight.heavy, color: colors.brand },
  shareText: { marginTop: 2, fontSize: font.small, color: colors.inkSoft },

  delete: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: vs(24), paddingVertical: vs(10) },
  deleteText: { color: colors.dangerStrong, fontWeight: weight.bold, fontSize: font.body },
});
