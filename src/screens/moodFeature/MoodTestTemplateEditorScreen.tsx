import React, { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, LoadingView, ScreenHeader } from "components/ui";
import { useKeyboardOverlap } from "hooks/useKeyboardOverlap";
import api from "api/axios";
import { colors, font, radius, spacing, weight } from "styles/theme";

type QuestionType = "SingleChoice" | "MultipleChoice" | "Text" | "Scale";
type Option = { text: string; value: number };
type Question = { key: string; text: string; questionType: QuestionType; isInverted: boolean; options: Option[] };
type Template = { id?: number; title: string; description: string; questions: Question[] };

const TYPES: { key: QuestionType; label: string; icon: React.ComponentProps<typeof Ionicons>["name"] }[] = [
  { key: "SingleChoice", label: "One answer", icon: "radio-button-on-outline" },
  { key: "MultipleChoice", label: "Several", icon: "checkbox-outline" },
  { key: "Scale", label: "Scale", icon: "options-outline" },
  { key: "Text", label: "Free text", icon: "chatbox-ellipses-outline" },
];
const TYPE_BY_NUMBER: QuestionType[] = ["SingleChoice", "MultipleChoice", "Text", "Scale"];

let keySeq = 0;
const newKey = () => `q${Date.now()}-${keySeq++}`;

const defaultOptions = (type: QuestionType): Option[] =>
  type === "Text"
    ? []
    : type === "Scale"
      ? [1, 2, 3, 4, 5].map((v) => ({ text: String(v), value: v }))
      : [
          { text: "Not good", value: 1 },
          { text: "Okay", value: 2 },
          { text: "Good", value: 3 },
        ];

const blankQuestion = (): Question => ({ key: newKey(), text: "", questionType: "SingleChoice", isInverted: false, options: defaultOptions("SingleChoice") });
const blankTemplate = (): Template => ({ title: "Daily Check-In", description: "", questions: [blankQuestion()] });

/**
 * The questions patients answer in the daily check-in. Editing the active template changes new check-ins only;
 * results already given keep their answers.
 */
export default function MoodTestTemplateEditorScreen() {
  const navigation = useNavigation<any>();
  const { ref, overlap } = useKeyboardOverlap();

  const [t, setT] = useState<Template>(blankTemplate());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/moodtest/template/active");
      const d = res.data;
      setT({
        id: d.id,
        title: d.title ?? "",
        description: d.description ?? "",
        questions: (d.questions ?? []).map((q: any) => {
          const type: QuestionType = typeof q.questionType === "number" ? TYPE_BY_NUMBER[q.questionType] ?? "SingleChoice" : q.questionType;
          const options: Option[] = [...(q.options ?? [])]
            .sort((a: any, b: any) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
            .map((o: any) => ({ text: o.text ?? "", value: o.value ?? 0 }));
          return {
            key: newKey(),
            text: q.questionText ?? q.text ?? "",
            questionType: type,
            isInverted: !!q.isInverted,
            options: type === "Text" ? [] : options.length ? options : defaultOptions(type),
          };
        }),
      });
    } catch {
      setT(blankTemplate()); // no active template yet: start one
    } finally {
      setDirty(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  /* ---------- editing ---------- */

  const change = (fn: (prev: Template) => Template) => {
    setT(fn);
    setDirty(true);
  };
  const setQ = (i: number, patch: Partial<Question>) =>
    change((p) => {
      const qs = [...p.questions];
      const next = { ...qs[i], ...patch };
      if (patch.questionType && patch.questionType !== qs[i].questionType) next.options = defaultOptions(patch.questionType);
      qs[i] = next;
      return { ...p, questions: qs };
    });
  const move = (i: number, dir: -1 | 1) =>
    change((p) => {
      const qs = [...p.questions];
      const j = i + dir;
      if (j < 0 || j >= qs.length) return p;
      [qs[i], qs[j]] = [qs[j], qs[i]];
      return { ...p, questions: qs };
    });
  const removeQ = (i: number) =>
    Alert.alert("Remove this question?", undefined, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => change((p) => ({ ...p, questions: p.questions.length > 1 ? p.questions.filter((_, k) => k !== i) : [blankQuestion()] })),
      },
    ]);
  const setOpt = (qi: number, oi: number, patch: Partial<Option>) =>
    setQ(qi, { options: t.questions[qi].options.map((o, k) => (k === oi ? { ...o, ...patch } : o)) });
  const addOpt = (qi: number) => {
    const opts = t.questions[qi].options;
    setQ(qi, { options: [...opts, { text: "", value: (opts[opts.length - 1]?.value ?? 0) + 1 }] });
  };
  const removeOpt = (qi: number, oi: number) => setQ(qi, { options: t.questions[qi].options.filter((_, k) => k !== oi) });

  /* ---------- saving ---------- */

  const problem = (): string | null => {
    if (!t.title.trim()) return "Give the check-in a title.";
    for (let i = 0; i < t.questions.length; i++) {
      const q = t.questions[i];
      if (!q.text.trim()) return `Question ${i + 1} has no text.`;
      if (q.questionType !== "Text") {
        if (q.options.length < 2) return `Question ${i + 1} needs at least 2 answers.`;
        if (q.options.some((o) => !o.text.trim())) return `Question ${i + 1} has an empty answer.`;
      }
    }
    return null;
  };

  const save = async () => {
    const err = problem();
    if (err) return Alert.alert("Almost there", err);
    setSaving(true);
    const payload = {
      title: t.title.trim(),
      description: t.description.trim() || null,
      setActive: true,
      questions: t.questions.map((q, i) => ({
        order: i + 1,
        text: q.text.trim(),
        questionType: q.questionType,
        isInverted: q.isInverted,
        options: q.questionType === "Text" ? [] : q.options.map((o, k) => ({ text: o.text.trim(), value: Number(o.value) || 0, order: k + 1 })),
      })),
    };
    try {
      if (t.id) await api.put(`/moodtest/template/${t.id}`, payload);
      else {
        const res = await api.post("/moodtest/template", payload);
        setT((p) => ({ ...p, id: res.data?.id }));
      }
      setDirty(false);
      Alert.alert("Saved", "Patients will see these questions in their next check-in.");
    } catch (e: any) {
      Alert.alert("Couldn't save", typeof e?.response?.data === "string" ? e.response.data : "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const startNew = () =>
    Alert.alert("Start a new check-in?", "The editor is cleared. Saving creates a new template and makes it the active one.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Start new",
        onPress: () => {
          setT(blankTemplate());
          setDirty(true);
        },
      },
    ]);

  const remove = () =>
    Alert.alert("Delete this check-in?", "Patients will have no daily check-in until another one is active.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await api.delete(`/moodtest/template/${t.id}`);
            await load();
          } catch (e: any) {
            Alert.alert("Couldn't delete", typeof e?.response?.data === "string" ? e.response.data : "Please try again.");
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

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader
        title="Check-in questions"
        leftAction={{ type: "back", onPress: close }}
        right={
          <TouchableOpacity onPress={save} disabled={saving || !dirty} hitSlop={10}>
            <Text style={[styles.save, (!dirty || saving) && styles.saveOff]}>{saving ? "Saving…" : "Save"}</Text>
          </TouchableOpacity>
        }
      />

      {loading ? (
        <LoadingView message="Loading the check-in…" />
      ) : (
        <View ref={ref} style={{ flex: 1, paddingBottom: overlap }}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.status}>
              <Ionicons name={t.id ? "radio" : "create-outline"} size={s(15)} color={t.id ? colors.success : colors.brand} />
              <Text style={[styles.statusText, { color: t.id ? colors.success : colors.brand }]}>
                {t.id ? "Active · patients answer these questions every day" : "New check-in · not saved yet"}
              </Text>
            </View>

            <Card>
              <Text style={styles.label}>Title</Text>
              <TextInput value={t.title} onChangeText={(title) => change((p) => ({ ...p, title }))} style={styles.input} placeholder="Daily Check-In" placeholderTextColor={colors.subtle} />
              <Text style={[styles.label, { marginTop: vs(12) }]}>Short description (optional)</Text>
              <TextInput
                value={t.description}
                onChangeText={(description) => change((p) => ({ ...p, description }))}
                style={[styles.input, styles.multi]}
                placeholder="What the check-in is for"
                placeholderTextColor={colors.subtle}
                multiline
              />
            </Card>

            <Text style={styles.section}>Questions ({t.questions.length})</Text>

            {t.questions.map((q, i) => (
              <Card key={q.key} style={styles.question}>
                <View style={styles.qHead}>
                  <View style={styles.qNumber}>
                    <Text style={styles.qNumberText}>{i + 1}</Text>
                  </View>
                  <View style={{ flex: 1 }} />
                  <TouchableOpacity onPress={() => move(i, -1)} disabled={i === 0} hitSlop={6} style={i === 0 && styles.off} accessibilityLabel="Move up">
                    <Ionicons name="arrow-up" size={s(18)} color={colors.inkSoft} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => move(i, 1)}
                    disabled={i === t.questions.length - 1}
                    hitSlop={6}
                    style={i === t.questions.length - 1 && styles.off}
                    accessibilityLabel="Move down"
                  >
                    <Ionicons name="arrow-down" size={s(18)} color={colors.inkSoft} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => removeQ(i)} hitSlop={6} accessibilityLabel="Remove question">
                    <Ionicons name="trash-outline" size={s(18)} color={colors.dangerStrong} />
                  </TouchableOpacity>
                </View>

                <TextInput
                  value={q.text}
                  onChangeText={(text) => setQ(i, { text })}
                  style={[styles.input, styles.qText]}
                  placeholder="e.g. How well did you sleep last night?"
                  placeholderTextColor={colors.subtle}
                  multiline
                />

                <View style={styles.types}>
                  {TYPES.map((ty) => {
                    const on = q.questionType === ty.key;
                    return (
                      <TouchableOpacity key={ty.key} style={[styles.type, on && styles.typeOn]} onPress={() => setQ(i, { questionType: ty.key })}>
                        <Ionicons name={ty.icon} size={s(14)} color={on ? "#fff" : colors.inkSoft} />
                        <Text style={[styles.typeText, on && styles.typeTextOn]}>{ty.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {q.questionType === "Text" ? (
                  <Text style={styles.helper}>The patient writes a short answer. It is not scored.</Text>
                ) : (
                  <>
                    <View style={styles.optHead}>
                      <Text style={styles.optHeadText}>Answer</Text>
                      <Text style={[styles.optHeadText, styles.optValueHead]}>Points</Text>
                    </View>
                    {q.options.map((o, k) => (
                      <View key={k} style={styles.opt}>
                        <TextInput
                          value={o.text}
                          onChangeText={(text) => setOpt(i, k, { text })}
                          style={[styles.input, styles.optText]}
                          placeholder={`Answer ${k + 1}`}
                          placeholderTextColor={colors.subtle}
                        />
                        <TextInput
                          value={String(o.value)}
                          onChangeText={(v) => setOpt(i, k, { value: Number(v.replace(/[^0-9-]/g, "")) || 0 })}
                          style={[styles.input, styles.optValue]}
                          keyboardType="number-pad"
                        />
                        <TouchableOpacity
                          onPress={() => removeOpt(i, k)}
                          disabled={q.options.length <= 2}
                          hitSlop={6}
                          style={q.options.length <= 2 && styles.off}
                          accessibilityLabel="Remove answer"
                        >
                          <Ionicons name="close-circle-outline" size={s(20)} color={colors.subtle} />
                        </TouchableOpacity>
                      </View>
                    ))}
                    <TouchableOpacity onPress={() => addOpt(i)} style={styles.addOpt}>
                      <Ionicons name="add" size={s(16)} color={colors.brand} />
                      <Text style={styles.addOptText}>Add answer</Text>
                    </TouchableOpacity>

                    <View style={styles.invert}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.invertTitle}>Higher points mean feeling worse</Text>
                        <Text style={styles.helper}>Turn on for questions like “How anxious were you?” so the score is reversed.</Text>
                      </View>
                      <Switch
                        value={q.isInverted}
                        onValueChange={(isInverted) => setQ(i, { isInverted })}
                        trackColor={{ true: colors.brandAccent, false: colors.borderStrong }}
                        thumbColor="#fff"
                      />
                    </View>
                  </>
                )}
              </Card>
            ))}

            <TouchableOpacity style={styles.addQ} onPress={() => change((p) => ({ ...p, questions: [...p.questions, blankQuestion()] }))}>
              <Ionicons name="add-circle-outline" size={s(20)} color={colors.brand} />
              <Text style={styles.addQText}>Add a question</Text>
            </TouchableOpacity>

            <Text style={styles.footnote}>Changes apply to new check-ins. Answers patients already gave are kept as they were.</Text>

            <View style={styles.footerActions}>
              <TouchableOpacity onPress={startNew} style={styles.footerBtn}>
                <Ionicons name="document-outline" size={s(16)} color={colors.brand} />
                <Text style={styles.footerText}>Start a new check-in</Text>
              </TouchableOpacity>
              {!!t.id && (
                <TouchableOpacity onPress={remove} style={styles.footerBtn}>
                  <Ionicons name="trash-outline" size={s(16)} color={colors.dangerStrong} />
                  <Text style={[styles.footerText, { color: colors.dangerStrong }]}>Delete</Text>
                </TouchableOpacity>
              )}
            </View>
          </ScrollView>
        </View>
      )}
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },
  save: { fontSize: font.body, fontWeight: weight.heavy, color: colors.brand },
  saveOff: { color: colors.subtle },
  status: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: vs(12) },
  statusText: { fontSize: font.small, fontWeight: weight.bold },

  label: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginBottom: vs(6) },
  input: {
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: vs(9),
    fontSize: font.body,
    color: colors.ink,
  },
  multi: { minHeight: vs(56), textAlignVertical: "top" },
  section: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginTop: vs(18), marginBottom: vs(8) },

  question: { marginBottom: vs(12) },
  qHead: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: vs(10) },
  qNumber: { width: s(26), height: s(26), borderRadius: s(13), backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  qNumberText: { color: "#fff", fontWeight: weight.black, fontSize: font.small },
  off: { opacity: 0.3 },
  qText: { minHeight: vs(48), fontWeight: weight.semibold, textAlignVertical: "top" },
  types: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: vs(10) },
  type: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: s(10),
    paddingVertical: vs(6),
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  typeText: { fontSize: font.small, fontWeight: weight.bold, color: colors.inkSoft },
  typeTextOn: { color: "#fff" },

  helper: { marginTop: vs(8), fontSize: font.small, lineHeight: s(18), color: colors.muted },
  optHead: { flexDirection: "row", marginTop: vs(12), marginBottom: vs(4) },
  optHeadText: { flex: 1, fontSize: font.caption, fontWeight: weight.heavy, color: colors.muted },
  optValueHead: { flex: 0, width: s(64) + s(28) },
  opt: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: vs(6) },
  optText: { flex: 1 },
  optValue: { width: s(64), textAlign: "center" },
  addOpt: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", paddingVertical: vs(6) },
  addOptText: { fontSize: font.small, fontWeight: weight.bold, color: colors.brand },
  invert: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: vs(8), paddingTop: vs(10), borderTopWidth: 1, borderTopColor: colors.border },
  invertTitle: { fontSize: font.body, fontWeight: weight.semibold, color: colors.ink },

  addQ: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: vs(14),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.brandAccent,
  },
  addQText: { fontSize: font.body, fontWeight: weight.bold, color: colors.brand },
  footnote: { marginTop: vs(14), fontSize: font.small, color: colors.muted, textAlign: "center" },
  footerActions: { flexDirection: "row", justifyContent: "center", gap: spacing.xl, marginTop: vs(16) },
  footerBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingVertical: vs(6) },
  footerText: { fontSize: font.small, fontWeight: weight.bold, color: colors.brand },
});
