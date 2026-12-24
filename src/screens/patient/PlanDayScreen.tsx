import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import { DAY_FACES, isEvening } from "constants/dayPlan";
import { MAX_TASKS, useDayPlan } from "hooks/useDayPlan";
import { useKeyboardOverlap } from "hooks/useKeyboardOverlap";
import { colors, font, radius, spacing, weight } from "styles/theme";

const IDEAS = ["Take a 10-minute walk", "Drink water with lunch", "Reply to one message I've been avoiding", "Go to bed by 23:00"];

/**
 * Plan today: one intention and a few small steps in the morning, a short reflection in the evening.
 * Saved to the server (the psychologist can follow it) and linked to the day's mood check-in.
 */
export default function PlanDayScreen() {
  const navigation = useNavigation<any>();
  const {
    plan, loaded, error, saveState, done, total, reload,
    setIntention, addTask, toggleTask, removeTask, setRating, setEveningNote,
  } = useDayPlan();
  const evening = isEvening();
  const [draft, setDraft] = useState("");
  const { ref, overlap } = useKeyboardOverlap();

  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const full = total >= MAX_TASKS;

  const submit = (text = draft) => {
    if (!text.trim() || full) return;
    addTask(text);
    setDraft("");
  };

  const reflection = (
    <>
      <View style={styles.sectionRow}>
        <Text style={styles.section}>Evening reflection</Text>
        {!evening && !plan.eveningRating && <Text style={styles.sectionHint}>best after {"17:00"}</Text>}
      </View>
      <Card>
        <Text style={styles.question}>How did today go?</Text>
        <View style={styles.faces}>
          {DAY_FACES.map((f) => {
            const on = plan.eveningRating === f.value;
            return (
              <TouchableOpacity
                key={f.value}
                style={[styles.face, on && styles.faceOn]}
                onPress={() => setRating(f.value)}
                accessibilityRole="button"
                accessibilityLabel={f.label}
                accessibilityState={{ selected: on }}
              >
                <Text style={styles.faceEmoji}>{f.emoji}</Text>
                <Text style={[styles.faceLabel, on && styles.faceLabelOn]}>{f.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        {!!plan.eveningRating && (
          <TextInput
            value={plan.eveningNote ?? ""}
            onChangeText={setEveningNote}
            placeholder="Anything you want to remember about today? (optional)"
            placeholderTextColor={colors.subtle}
            style={styles.intention}
            multiline
            maxLength={500}
          />
        )}
        {!!plan.eveningRating && (
          <Text style={styles.journalLink} onPress={() => navigation.navigate("JournalEntry", { prompt: "Evening thoughts" })}>
            Want to write more? Open your journal →
          </Text>
        )}
        {plan.moodScore != null && (
          <Text style={styles.moodLink}>Today's check-in score: {plan.moodScore}</Text>
        )}
      </Card>
    </>
  );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader
        title="Plan your day"
        leftAction={{ type: "back", onPress: () => navigation.goBack() }}
        right={
          saveState === "idle" ? undefined : (
            <Text style={[styles.saveState, saveState === "error" && { color: colors.dangerStrong }]}>
              {saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved" : "Not saved"}
            </Text>
          )
        }
      />

      {!loaded ? (
        <LoadingView message="Loading your plan…" />
      ) : error ? (
        <EmptyState message="We couldn't load today's plan." actionLabel="Retry" onAction={reload} />
      ) : (
      <View ref={ref} style={{ flex: 1, paddingBottom: overlap }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={styles.date}>{today}</Text>

          {/* Guide */}
          <Card style={styles.guide} onPress={() => navigation.navigate("MindfulnessExercises")}>
            <View style={styles.play}>
              <Ionicons name="leaf" size={s(20)} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.guideTitle}>Start with a calm minute</Text>
              <Text style={styles.guideText}>A short breathing exercise helps you plan with a clear head.</Text>
            </View>
            <Ionicons name="chevron-forward" size={s(18)} color={colors.brand} />
          </Card>

          {evening && reflection}

          {/* Intention */}
          <Text style={styles.section}>Today’s intention</Text>
          <Card>
            <Text style={styles.question}>What is one thing you can do today to make your day easier?</Text>
            <TextInput
              value={plan.intention ?? ""}
              onChangeText={setIntention}
              placeholder="e.g. Take my breaks away from the screen"
              placeholderTextColor={colors.subtle}
              style={styles.intention}
              multiline
              maxLength={200}
            />
          </Card>

          {/* Steps */}
          <View style={styles.sectionRow}>
            <Text style={styles.section}>Small steps</Text>
            {total > 0 && (
              <Text style={styles.counter}>
                {done}/{total} done
              </Text>
            )}
          </View>

          <Card style={{ paddingVertical: spacing.sm }}>
            {plan.tasks.map((t) => (
              <View key={t.id} style={styles.task}>
                <TouchableOpacity
                  onPress={() => toggleTask(t.id)}
                  style={[styles.check, t.done && styles.checkOn]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: t.done }}
                >
                  {t.done && <Ionicons name="checkmark" size={s(15)} color="#fff" />}
                </TouchableOpacity>
                <Text style={[styles.taskText, t.done && styles.taskDone]} onPress={() => toggleTask(t.id)}>
                  {t.text}
                </Text>
                <TouchableOpacity onPress={() => removeTask(t.id)} hitSlop={10} accessibilityLabel="Remove step">
                  <Ionicons name="close" size={s(18)} color={colors.subtle} />
                </TouchableOpacity>
              </View>
            ))}

            {full ? (
              <Text style={styles.full}>Five steps is plenty for one day.</Text>
            ) : (
              <View style={styles.addRow}>
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  placeholder={total === 0 ? "Add your first small step" : "Add another step"}
                  placeholderTextColor={colors.subtle}
                  style={styles.addInput}
                  onSubmitEditing={() => submit()}
                  returnKeyType="done"
                  blurOnSubmit={false}
                  maxLength={80}
                />
                <TouchableOpacity
                  onPress={() => submit()}
                  style={[styles.addBtn, !draft.trim() && styles.addBtnOff]}
                  disabled={!draft.trim()}
                  accessibilityLabel="Add step"
                >
                  <Ionicons name="add" size={s(20)} color="#fff" />
                </TouchableOpacity>
              </View>
            )}
          </Card>

          {total === 0 && (
            <>
              <Text style={styles.ideasTitle}>Need an idea?</Text>
              <View style={styles.ideas}>
                {IDEAS.map((idea) => (
                  <TouchableOpacity key={idea} style={styles.idea} onPress={() => submit(idea)} activeOpacity={0.85}>
                    <Text style={styles.ideaText}>{idea}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {total > 0 && done === total && (
            <Card style={styles.celebrate}>
              <Ionicons name="sparkles" size={s(20)} color={colors.brand} />
              <Text style={styles.celebrateText}>All done for today. Well done, rest is part of the plan too.</Text>
            </Card>
          )}

          {!evening && reflection}

          <Text style={styles.note}>Your psychologist can see your plans and reflections. Each day starts with a fresh page.</Text>
        </ScrollView>
      </View>
      )}

    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },
  date: { fontSize: font.small, fontWeight: weight.bold, color: colors.muted, marginBottom: vs(10) },

  guide: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.brandSoft, borderColor: "#D3E6EC" },
  play: { width: s(46), height: s(46), borderRadius: s(23), backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  guideTitle: { fontSize: font.title, fontWeight: weight.heavy, color: colors.brand },
  guideText: { marginTop: 2, fontSize: font.small, color: colors.inkSoft },

  section: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginTop: vs(20), marginBottom: vs(8) },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  counter: { fontSize: font.small, fontWeight: weight.heavy, color: colors.brandAccent, marginBottom: vs(8) },

  question: { fontSize: font.body, fontWeight: weight.bold, color: colors.ink, lineHeight: s(20) },
  intention: {
    marginTop: vs(10),
    minHeight: vs(64),
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: font.body,
    color: colors.ink,
    textAlignVertical: "top",
  },

  task: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: vs(10) },
  check: {
    width: s(24),
    height: s(24),
    borderRadius: s(7),
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  checkOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  taskText: { flex: 1, fontSize: font.body, color: colors.ink },
  taskDone: { color: colors.subtle, textDecorationLine: "line-through" },

  addRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: vs(8) },
  addInput: {
    flex: 1,
    height: s(42),
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    fontSize: font.body,
    color: colors.ink,
  },
  addBtn: { width: s(42), height: s(42), borderRadius: s(21), backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  addBtnOff: { backgroundColor: colors.borderStrong },
  full: { paddingVertical: vs(10), fontSize: font.small, color: colors.muted, textAlign: "center" },

  ideasTitle: { marginTop: vs(16), marginBottom: vs(8), fontSize: font.small, fontWeight: weight.bold, color: colors.muted },
  ideas: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  idea: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: s(12), paddingVertical: vs(7) },
  ideaText: { fontSize: font.small, fontWeight: weight.semibold, color: colors.brand },

  celebrate: { marginTop: vs(14), flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.brandSoft, borderColor: "#D3E6EC" },
  celebrateText: { flex: 1, fontSize: font.body, color: colors.brand, fontWeight: weight.semibold },

  saveState: { fontSize: font.caption, fontWeight: weight.bold, color: colors.muted },
  sectionHint: { fontSize: font.caption, color: colors.subtle, marginBottom: vs(8) },
  faces: { flexDirection: "row", justifyContent: "space-between", marginTop: vs(12), gap: s(4) },
  face: { flex: 1, alignItems: "center", paddingVertical: vs(8), borderRadius: radius.md, borderWidth: 1, borderColor: "transparent" },
  faceOn: { backgroundColor: colors.brandSoft, borderColor: "#D3E6EC" },
  faceEmoji: { fontSize: s(26) },
  faceLabel: { marginTop: 4, fontSize: s(10.5), color: colors.muted, fontWeight: weight.semibold },
  faceLabelOn: { color: colors.brand, fontWeight: weight.heavy },
  journalLink: { marginTop: vs(10), fontSize: font.small, fontWeight: weight.bold, color: colors.brand },
  moodLink: { marginTop: vs(10), fontSize: font.small, color: colors.brandAccent, fontWeight: weight.bold },
  note: { marginTop: vs(20), fontSize: font.caption, color: colors.subtle, textAlign: "center" },

});
