import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import AppSaveView from "components/views/AppSaveView";
import { Card, EmptyState, LoadingView, ScreenHeader, SectionTitle } from "components/ui";
import api from "api/axios";
import { colors, font, radius, spacing, weight } from "styles/theme";
import { s, vs } from "react-native-size-matters";

type LabelDto = { label: string; percentage: number };

type AnswerDto = {
  moodQuestionId: number;
  questionText: string;
  responseText?: string | null;
  selectedOptionText?: string | null;
  score?: number | null;
};

type ResultDto = {
  resultId: number;
  score?: number | null;
  feedback?: string | null;
  labels?: LabelDto[];
  answers?: AnswerDto[];
};

const answerText = (a: AnswerDto) =>
  a.responseText ?? a.selectedOptionText ?? (a.score != null ? `Score: ${a.score}` : "-");

export default function MoodTestResultScreen({ route, navigation }: any) {
  const { resultId } = route.params;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ResultDto | null>(null);

  const loadResult = async () => {
    try {
      setLoading(true);
      const res = await api.get<ResultDto>(`/moodtest/result/${resultId}`);
      setData(res.data);
    } catch (e: any) {
      console.log("loadResult error:", e?.response?.status, e?.response?.data || e?.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResult();
  }, [resultId]);

  let body: React.ReactNode;

  if (loading) {
    body = <LoadingView message="Loading result…" />;
  } else if (!data) {
    body = <EmptyState message="Failed to load result." actionLabel="Retry" onAction={loadResult} />;
  } else {
    body = (
      <ScrollView contentContainerStyle={styles.container}>
        <Card style={styles.resultCard}>
          <SectionTitle>Today’s Result</SectionTitle>
          <View style={styles.scoreRow}>
            <Text style={styles.scoreLabel}>Score</Text>
            <Text style={styles.scoreValue}>{data.score ?? "-"}</Text>
          </View>
          {!!data.feedback && <Text style={styles.feedback}>{data.feedback}</Text>}
        </Card>

        {!!data.labels?.length && (
          <View style={styles.section}>
            <SectionTitle>Emotional signals</SectionTitle>
            <View style={styles.labelRow}>
              {data.labels.map((l) => (
                <View key={l.label} style={styles.signal}>
                  <Text style={styles.signalText}>
                    {l.label} · {l.percentage}%
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {!!data.answers?.length && (
          <View style={styles.section}>
            <SectionTitle>Your answers</SectionTitle>
            {data.answers.map((a) => (
              <Card key={a.moodQuestionId} style={styles.answerCard}>
                <Text style={styles.answerQuestion}>{a.questionText}</Text>
                <Text style={styles.answerValue}>{answerText(a)}</Text>
              </Card>
            ))}
          </View>
        )}

        <TouchableOpacity style={styles.done} onPress={() => navigation.goBack()} activeOpacity={0.85}>
          <Text style={styles.doneText}>Done</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <AppSaveView style={{ backgroundColor: colors.canvas }} safeAreaStyle={{ backgroundColor: colors.canvas }} noPadding>
      <ScreenHeader title="Your Check-In" leftAction={{ type: "close", onPress: () => navigation.goBack() }} />
      {body}
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: vs(30) },
  section: { marginBottom: vs(20) },

  resultCard: { marginBottom: vs(18), backgroundColor: colors.brandSoft, borderColor: "#D3E6EC" },
  scoreRow: { flexDirection: "row", alignItems: "baseline", gap: spacing.sm, marginBottom: vs(6) },
  scoreLabel: { fontSize: font.body, color: colors.inkSoft },
  scoreValue: { fontSize: s(30), fontWeight: weight.black, color: colors.brand },
  feedback: { fontSize: font.body, lineHeight: s(21), color: colors.inkSoft },

  labelRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  signal: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: s(12),
    paddingVertical: vs(6),
  },
  signalText: { fontSize: font.small, fontWeight: weight.bold, color: colors.brand },

  answerCard: { marginBottom: vs(10), padding: spacing.md + 2 },
  answerQuestion: { fontSize: font.small, color: colors.muted, marginBottom: 4 },
  answerValue: { fontSize: font.body, fontWeight: weight.bold, color: colors.ink },

  done: {
    height: vs(50),
    borderRadius: radius.lg,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  doneText: { color: "#fff", fontSize: font.body, fontWeight: weight.bold },
});
