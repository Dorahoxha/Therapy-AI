import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { EmptyState, LoadingView, ScreenHeader } from "components/ui";
import api from "api/axios";
import { useKeyboardOverlap } from "hooks/useKeyboardOverlap";
import { colors, font, radius, spacing, weight } from "styles/theme";

type OptionDto = { id: number; text: string; value: number; displayOrder: number };
type QuestionDto = { id: number; questionText: string; questionType: string; options?: OptionDto[] };
type TemplateDto = { id: number; title: string; description?: string | null; questions: QuestionDto[] };

type SubmitRequest = {
  templateId: number;
  startTimeUtc?: string; // ISO
  durationSeconds: number;
  answers: { moodQuestionId: number; responseText?: string | null; score?: number | null }[];
};

const isText = (q: QuestionDto) => (q.questionType ?? "").toLowerCase().includes("text");
const sortedOptions = (q: QuestionDto) => (q.options ?? []).slice().sort((a, b) => a.displayOrder - b.displayOrder);
/** Options that are just emoji ("😀") are shown as a row of round buttons instead of a list. */
const isEmojiQuestion = (q: QuestionDto) => {
  const opts = sortedOptions(q);
  return opts.length > 0 && opts.every((o) => o.text.trim().length <= 3);
};

/** The daily check-in: one question per step, with progress, so it feels short and calm. */
export default function MoodTestScreen() {
  const navigation = useNavigation<any>();
  const keyboard = useKeyboardOverlap();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [template, setTemplate] = useState<TemplateDto | null>(null);
  const [step, setStep] = useState(0);
  const [textAnswers, setTextAnswers] = useState<Record<number, string>>({});
  const [scoreAnswers, setScoreAnswers] = useState<Record<number, number>>({});
  const [startedAt] = useState(() => new Date());

  const loadTemplate = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/moodtest/template/active");
      setTemplate(res.data);
    } catch {
      setTemplate(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTemplate();
  }, [loadTemplate]);

  // Scale / emoji questions first, free-text last (it is optional)
  const questions = useMemo(() => {
    const all = template?.questions ?? [];
    return [...all.filter((q) => !isText(q)), ...all.filter(isText)];
  }, [template]);

  const lastQuestion = template?.questions[template.questions.length - 1];
  const isOptional = (q: QuestionDto) => !!lastQuestion && q.id === lastQuestion.id && isText(q);
  const isAnswered = (q: QuestionDto) => (isText(q) ? !!textAnswers[q.id]?.trim() : scoreAnswers[q.id] !== undefined);

  const submit = async () => {
    if (!template || submitting) return;
    if (questions.some((q) => !isOptional(q) && !isAnswered(q))) {
      Alert.alert("Almost there", "Please answer all required questions.");
      return;
    }
    setSubmitting(true);
    try {
      const payload: SubmitRequest = {
        templateId: template.id,
        startTimeUtc: startedAt.toISOString(),
        durationSeconds: Math.max(1, Math.floor((Date.now() - startedAt.getTime()) / 1000)),
        answers: template.questions.map((q) => ({
          moodQuestionId: q.id,
          responseText: textAnswers[q.id] ?? null,
          score: scoreAnswers[q.id] ?? null,
        })),
      };
      const res = await api.post("/moodtest/submit", payload);
      // replace, so going back from the result returns to Home and not to the filled-in form
      navigation.replace("MoodTestResult", { resultId: res.data.resultId });
    } catch (e: any) {
      const already = e?.response?.status === 409;
      Alert.alert(
        already ? "Already done today" : "Couldn't submit",
        already ? "You have already completed today's check-in." : "Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  /* ------------------------------ states ------------------------------ */

  const shell = (body: React.ReactNode, title = "Daily Check-In") => (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader title={title} leftAction={{ type: "close", onPress: () => navigation.goBack() }} />
      {body}
    </AppSaveView>
  );

  if (loading) return shell(<LoadingView message="Loading your check-in…" />);

  if (!template || questions.length === 0) {
    return shell(
      <EmptyState
        message="There is no check-in available right now. Please try again later."
        actionLabel="Retry"
        onAction={loadTemplate}
      />
    );
  }

  /* ------------------------------ the step ------------------------------ */

  const q = questions[step];
  const isLast = step === questions.length - 1;
  const canContinue = isAnswered(q) || isOptional(q);
  const progress = (step + 1) / questions.length;

  const onContinue = () => (isLast ? submit() : setStep(step + 1));
  const continueLabel = submitting
    ? "Submitting…"
    : isLast
    ? isOptional(q) && !isAnswered(q)
      ? "Skip and finish"
      : "Finish"
    : "Continue";

  const options = sortedOptions(q);

  return shell(
    <View ref={keyboard.ref} collapsable={false} style={[styles.body, { paddingBottom: keyboard.overlap }]}>
      {/* progress */}
      <View style={styles.progressWrap}>
        <Text style={styles.progressText}>
          Question {step + 1} of {questions.length}
          {isOptional(q) ? " · optional" : ""}
        </Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Text style={styles.question}>{q.questionText}</Text>

        {isText(q) ? (
          <TextInput
            style={styles.input}
            placeholder="Write here…"
            placeholderTextColor={colors.subtle}
            value={textAnswers[q.id] ?? ""}
            onChangeText={(t) => setTextAnswers((prev) => ({ ...prev, [q.id]: t }))}
            multiline
            textAlignVertical="top"
          />
        ) : options.length === 0 ? (
          <Text style={styles.missing}>No options are set up for this question.</Text>
        ) : isEmojiQuestion(q) ? (
          <View style={styles.emojiRow}>
            {options.map((o) => {
              const active = scoreAnswers[q.id] === o.value;
              return (
                <TouchableOpacity
                  key={o.id}
                  style={[styles.emoji, active && styles.emojiActive]}
                  activeOpacity={0.85}
                  onPress={() => setScoreAnswers((prev) => ({ ...prev, [q.id]: o.value }))}
                >
                  <Text style={styles.emojiText}>{o.text}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          options.map((o) => {
            const active = scoreAnswers[q.id] === o.value;
            return (
              <TouchableOpacity
                key={o.id}
                style={[styles.option, active && styles.optionActive]}
                activeOpacity={0.85}
                onPress={() => setScoreAnswers((prev) => ({ ...prev, [q.id]: o.value }))}
              >
                <Text style={[styles.optionText, active && styles.optionTextActive]}>{o.text}</Text>
                {active && <Ionicons name="checkmark-circle" size={22} color={colors.brand} />}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* footer */}
      <View style={styles.footer}>
        {step > 0 ? (
          <TouchableOpacity style={styles.back} onPress={() => setStep(step - 1)} activeOpacity={0.8}>
            <Ionicons name="chevron-back" size={22} color={colors.brand} />
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          style={[styles.continue, (!canContinue || submitting) && styles.continueDisabled]}
          disabled={!canContinue || submitting}
          onPress={onContinue}
          activeOpacity={0.9}
        >
          <Text style={styles.continueText}>{continueLabel}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  body: { flex: 1 },

  progressWrap: { paddingHorizontal: spacing.lg, paddingTop: vs(13) },
  progressText: { fontSize: s(12.5), color: colors.muted, fontWeight: weight.semibold, marginBottom: vs(7) },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3, backgroundColor: colors.brandAccent },

  content: { padding: spacing.lg, paddingTop: vs(20), flexGrow: 1 },
  question: { fontSize: s(19.5), fontWeight: weight.heavy, color: colors.ink, marginBottom: vs(19), lineHeight: s(26) },
  missing: { color: colors.muted, fontStyle: "italic" },

  emojiRow: { flexDirection: "row", justifyContent: "space-between" },
  emoji: {
    width: s(53),
    height: s(53),
    borderRadius: s(26.5),
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  emojiActive: { backgroundColor: colors.brandSoft, borderColor: colors.brand, transform: [{ scale: 1.08 }] },
  emojiText: { fontSize: s(25) },

  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: vs(51),
    borderRadius: radius.lg - 1,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: s(15),
    paddingVertical: vs(11),
    marginBottom: vs(9),
  },
  optionActive: { borderColor: colors.brand, backgroundColor: colors.brandSoft },
  optionText: { flex: 1, fontSize: s(15), color: colors.ink, paddingRight: s(8) },
  optionTextActive: { fontWeight: weight.heavy, color: colors.brand },

  input: {
    minHeight: vs(120),
    borderRadius: radius.lg - 1,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: s(14),
    fontSize: font.title,
    color: colors.ink,
  },

  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(10),
    paddingHorizontal: spacing.lg,
    paddingVertical: vs(14),
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  back: {
    width: s(49),
    height: vs(49),
    borderRadius: radius.lg - 1,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  continue: {
    flex: 1,
    height: vs(49),
    borderRadius: radius.lg - 1,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  continueDisabled: { opacity: 0.4 },
  continueText: { color: colors.surface, fontSize: s(15.5), fontWeight: weight.heavy },
});
