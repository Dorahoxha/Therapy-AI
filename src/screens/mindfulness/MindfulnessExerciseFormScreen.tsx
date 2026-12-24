import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, ScreenHeader } from "components/ui";
import { useKeyboardOverlap } from "hooks/useKeyboardOverlap";
import { createExercise, MindfulnessExerciseAdminDto, updateExercise } from "api/dto/mindfulness";
import { CATEGORIES } from "constants/mindfulness";
import { colors, font, radius, spacing, weight } from "styles/theme";

// Server enum numbers
const CATEGORY_NUMBER: Record<string, number> = { Breathing: 1, BodyScan: 2, Meditation: 3, Relaxation: 4, StressRelief: 5, Anxiety: 6, Sleep: 7 };
const LEVELS = [
  { label: "Easy", value: 0 },
  { label: "Medium", value: 1 },
  { label: "Hard", value: 2 },
];
const DURATIONS = [3, 5, 10, 15, 20];

type Source = "file" | "youtube";

const isYouTube = (url: string) => /^(https?:\/\/)?(www\.|m\.)?(youtube\.com\/(watch\?v=|shorts\/)|youtu\.be\/)[\w-]{6,}/i.test(url.trim());

/** Create or edit an exercise: what it is, then its media (a YouTube link here, or a file on the next screen). */
export default function MindfulnessExerciseFormScreen({ navigation, route }: any) {
  const mode: "create" | "edit" = route?.params?.mode ?? "create";
  const exercise: MindfulnessExerciseAdminDto | undefined = route?.params?.exercise;
  const { ref, overlap } = useKeyboardOverlap();

  const [title, setTitle] = useState(exercise?.title ?? "");
  const [description, setDescription] = useState(exercise?.description ?? "");
  const [category, setCategory] = useState<number>(CATEGORY_NUMBER[exercise?.category ?? ""] ?? 1);
  const [level, setLevel] = useState<number>(LEVELS.find((l) => l.label === exercise?.level)?.value ?? 0);
  const [mediaType, setMediaType] = useState<number>(exercise?.mediaType === "Audio" ? 1 : 0);
  const [minutes, setMinutes] = useState(String(exercise?.durationInMinutes ?? 5));
  const [source, setSource] = useState<Source>(exercise?.mediaProvider === "YouTube" ? "youtube" : "file");
  const [link, setLink] = useState(exercise?.mediaProvider === "YouTube" ? exercise?.mediaUrl ?? "" : "");
  const [thumb, setThumb] = useState(exercise?.thumbnailUrl ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const dur = parseInt(minutes, 10);
    if (!title.trim()) return Alert.alert("Almost there", "Give the exercise a title.");
    if (!description.trim()) return Alert.alert("Almost there", "Add a short description for patients.");
    if (isNaN(dur) || dur < 1 || dur > 240) return Alert.alert("Almost there", "The length must be between 1 and 240 minutes.");
    if (source === "youtube" && !isYouTube(link)) return Alert.alert("Check the link", "Paste a YouTube link, for example https://www.youtube.com/watch?v=…");

    // a YouTube video brings its own picture when none is given
    const ytId = source === "youtube" ? link.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{6,})/)?.[1] : null;
    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      level,
      durationInMinutes: dur,
      mediaType: source === "youtube" ? 0 : mediaType,
      thumbnailUrl: thumb.trim() || (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : null),
      mediaUrl: source === "youtube" ? link.trim() : undefined,
    };

    setSaving(true);
    try {
      if (mode === "create") {
        const created = await createExercise(payload);
        if (source === "file") {
          // next step: choose the file
          navigation.replace("MindfulnessExerciseUpload", { exerciseId: created.id, title: created.title, mediaType: mediaType === 1 ? "Audio" : "Video" });
        } else {
          Alert.alert("Exercise saved", "An admin publishes it so patients can see it.");
          navigation.goBack();
        }
      } else {
        await updateExercise(exercise!.id, payload);
        if (source === "file" && exercise?.mediaProvider === "YouTube") {
          // switching from a YouTube link to a file: choose the file now
          navigation.replace("MindfulnessExerciseUpload", { exerciseId: exercise.id, title: payload.title, mediaType: mediaType === 1 ? "Audio" : "Video" });
        } else navigation.goBack();
      }
    } catch (e: any) {
      Alert.alert("Couldn't save", typeof e?.response?.data === "string" ? e.response.data : "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader
        title={mode === "create" ? "New exercise" : "Edit exercise"}
        leftAction={{ type: "close", onPress: () => navigation.goBack() }}
        right={
          <TouchableOpacity onPress={save} disabled={saving} hitSlop={10}>
            <Text style={[styles.save, saving && styles.saveOff]}>{saving ? "Saving…" : mode === "create" && source === "file" ? "Next" : "Save"}</Text>
          </TouchableOpacity>
        }
      />
      <View ref={ref} style={{ flex: 1, paddingBottom: overlap }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Card>
            <Text style={styles.label}>Title</Text>
            <TextInput value={title} onChangeText={setTitle} style={styles.input} placeholder="e.g. Box breathing (4-4-4-4)" placeholderTextColor={colors.subtle} maxLength={200} />
            <Text style={[styles.label, styles.mt]}>Description for patients</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              style={[styles.input, styles.multi]}
              placeholder="What it helps with, when to use it, any safety note"
              placeholderTextColor={colors.subtle}
              multiline
            />
          </Card>

          <Text style={styles.section}>Category</Text>
          <View style={styles.chips}>
            {CATEGORIES.map((c) => {
              const on = category === CATEGORY_NUMBER[c.key];
              return (
                <TouchableOpacity key={c.key} style={[styles.chip, on && styles.chipOn]} onPress={() => setCategory(CATEGORY_NUMBER[c.key])}>
                  <Ionicons name={c.icon} size={s(14)} color={on ? "#fff" : colors.inkSoft} />
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{c.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.section}>Level</Text>
          <View style={styles.chips}>
            {LEVELS.map((l) => (
              <TouchableOpacity key={l.value} style={[styles.chip, level === l.value && styles.chipOn]} onPress={() => setLevel(l.value)}>
                <Text style={[styles.chipText, level === l.value && styles.chipTextOn]}>{l.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.section}>Length (minutes)</Text>
          <View style={styles.chips}>
            {DURATIONS.map((d) => (
              <TouchableOpacity key={d} style={[styles.chip, minutes === String(d) && styles.chipOn]} onPress={() => setMinutes(String(d))}>
                <Text style={[styles.chipText, minutes === String(d) && styles.chipTextOn]}>{d}</Text>
              </TouchableOpacity>
            ))}
            <TextInput
              value={DURATIONS.map(String).includes(minutes) ? "" : minutes}
              onChangeText={(v) => setMinutes(v.replace(/[^0-9]/g, ""))}
              style={[styles.input, styles.minutes]}
              placeholder="other"
              placeholderTextColor={colors.subtle}
              keyboardType="number-pad"
              maxLength={3}
            />
          </View>

          <Text style={styles.section}>Media</Text>
          <View style={styles.segment}>
            {(["file", "youtube"] as Source[]).map((src) => (
              <TouchableOpacity key={src} style={[styles.segmentBtn, source === src && styles.segmentOn]} onPress={() => setSource(src)}>
                <Ionicons name={src === "file" ? "cloud-upload-outline" : "logo-youtube"} size={s(15)} color={source === src ? colors.brand : colors.muted} />
                <Text style={[styles.segmentText, source === src && styles.segmentTextOn]}>{src === "file" ? "Upload a file" : "YouTube link"}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {source === "file" ? (
            <Card style={styles.mt}>
              <Text style={styles.label}>Type of file</Text>
              <View style={styles.chips}>
                {[
                  { label: "Video", value: 0, icon: "videocam-outline" as const },
                  { label: "Audio", value: 1, icon: "headset-outline" as const },
                ].map((m) => (
                  <TouchableOpacity key={m.value} style={[styles.chip, mediaType === m.value && styles.chipOn]} onPress={() => setMediaType(m.value)}>
                    <Ionicons name={m.icon} size={s(14)} color={mediaType === m.value ? "#fff" : colors.inkSoft} />
                    <Text style={[styles.chipText, mediaType === m.value && styles.chipTextOn]}>{m.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.helper}>
                {mode === "create" ? "After saving you choose the file from the phone." : "Use “Replace media” in the list to change the file."}
              </Text>
            </Card>
          ) : (
            <Card style={styles.mt}>
              <Text style={styles.label}>YouTube link</Text>
              <TextInput
                value={link}
                onChangeText={setLink}
                style={styles.input}
                placeholder="https://www.youtube.com/watch?v=…"
                placeholderTextColor={colors.subtle}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
              <Text style={styles.helper}>Patients open it in the YouTube app. Use videos from sources you trust clinically.</Text>
            </Card>
          )}

          <Text style={styles.section}>Picture (optional)</Text>
          <TextInput
            value={thumb}
            onChangeText={setThumb}
            style={styles.input}
            placeholder={source === "youtube" ? "Leave empty to use the video's picture" : "Link to an image"}
            placeholderTextColor={colors.subtle}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />

          <TouchableOpacity style={[styles.primary, saving && { opacity: 0.6 }]} onPress={save} disabled={saving}>
            <Ionicons name={mode === "create" && source === "file" ? "arrow-forward" : "checkmark"} size={s(18)} color="#fff" />
            <Text style={styles.primaryText}>{saving ? "Saving…" : mode === "create" && source === "file" ? "Next: choose the file" : "Save exercise"}</Text>
          </TouchableOpacity>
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
  label: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginBottom: vs(6) },
  mt: { marginTop: vs(12) },
  section: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginTop: vs(18), marginBottom: vs(8) },
  input: {
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: vs(9),
    fontSize: font.body,
    color: colors.ink,
  },
  multi: { minHeight: vs(90), textAlignVertical: "top" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, alignItems: "center" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: s(12),
    paddingVertical: vs(7),
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { fontSize: font.small, fontWeight: weight.bold, color: colors.inkSoft },
  chipTextOn: { color: "#fff" },
  minutes: { width: s(70), textAlign: "center", paddingVertical: vs(6) },
  segment: { flexDirection: "row", backgroundColor: colors.surfaceSunken, borderRadius: radius.pill, padding: 3 },
  segmentBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingVertical: vs(8), borderRadius: radius.pill },
  segmentOn: { backgroundColor: colors.surface, elevation: 2, shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 4 },
  segmentText: { fontSize: font.small, fontWeight: weight.bold, color: colors.muted },
  segmentTextOn: { color: colors.brand },
  helper: { marginTop: vs(8), fontSize: font.small, lineHeight: s(18), color: colors.muted },
  primary: {
    marginTop: vs(22),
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
