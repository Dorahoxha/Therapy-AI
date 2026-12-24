import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LineChart } from "react-native-chart-kit";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import api from "api/axios";
import { colors, font, radius, spacing, weight } from "styles/theme";
import { localDateKey, dateFromKey } from "utils/dates";
import PlanMoodInsight from "components/routine/PlanMoodInsight";
import { DayPlanSummaryDto, getMyDayPlanSummary, getPatientDayPlanSummary } from "api/dayPlan";

type MoodLabelDto = { label: string; percentage: number };

type MoodHistoryItemDto = {
  resultId: number;
  startTimeUtc: string;
  durationSeconds: number;
  score: number | null;
  feedback?: string | null;
  labels: MoodLabelDto[];
};

const startOfWeekMonday = (d: Date) => {
  const date = new Date(d);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7)); // Monday = 0
  date.setHours(0, 0, 0, 0);
  return date;
};
const addDays = (d: Date, days: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
};
const shortDay = (d: Date) => d.toLocaleDateString([], { day: "2-digit", month: "short" });

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return (
    d.toLocaleDateString([], { weekday: "short", month: "short", day: "2-digit" }) +
    " · " +
    d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  );
};

/**
 * Check-in history: a weekly score chart (swipe for earlier weeks) and the list of check-ins.
 * Patients see their own; a psychologist arrives with patientId / patientName.
 */
export default function MoodHistoryScreen({ route }: any) {
  const navigation = useNavigation<any>();
  const patientId: number | undefined = route.params?.patientId;
  const patientName: string | undefined = route.params?.patientName;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [items, setItems] = useState<MoodHistoryItemDto[]>([]);
  const [planSummary, setPlanSummary] = useState<DayPlanSummaryDto | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(false);
      // No patientId means the signed-in patient is looking at their own history.
      const url = patientId ? `/moodtest/patient/${patientId}/history` : "/moodtest/my/history";
      const res = await api.get(url);
      setItems(res.data ?? []);

      // Planning vs mood; optional, so a failure here does not hide the history.
      (patientId ? getPatientDayPlanSummary(patientId) : getMyDayPlanSummary())
        .then(setPlanSummary)
        .catch(() => setPlanSummary(null));
    } catch (e: any) {
      console.log("history error:", e?.response?.status);
      setItems([]);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  // Refresh whenever the screen is focused (e.g. coming back from a result)
  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  // The chart is as wide as the card's inside, measured rather than guessed.
  const [chartWidth, setChartWidth] = useState(0);

  const weeks = useMemo(() => {
    const scored = items
      .filter((x) => x.score != null)
      .sort((a, b) => new Date(a.startTimeUtc).getTime() - new Date(b.startTimeUtc).getTime());

    const byWeek = new Map<string, MoodHistoryItemDto[]>();
    for (const it of scored) {
      const key = localDateKey(startOfWeekMonday(new Date(it.startTimeUtc)));
      byWeek.set(key, [...(byWeek.get(key) ?? []), it]);
    }

    return [...byWeek.keys()].sort().map((key) => {
      const start = dateFromKey(key);
      const list = byWeek.get(key)!;
      return {
        key,
        rangeLabel: `${shortDay(start)} – ${shortDay(addDays(start, 6))}`,
        labels: list.map((x) => new Date(x.startTimeUtc).toLocaleDateString([], { weekday: "short" })),
        data: list.map((x) => x.score as number),
      };
    });
  }, [items]);

  const scrollRef = useRef<ScrollView>(null);
  const [weekIndex, setWeekIndex] = useState(0);

  // Open on the newest week (rightmost page)
  useEffect(() => {
    if (!weeks.length || !chartWidth) return;
    const last = weeks.length - 1;
    setWeekIndex(last);
    setTimeout(() => scrollRef.current?.scrollTo({ x: last * chartWidth, animated: false }), 0);
  }, [weeks, chartWidth]);

  const onWeekScrollEnd = (e: any) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / (chartWidth || 1));
    setWeekIndex(Math.max(0, Math.min(idx, weeks.length - 1)));
  };

  const scores = items.filter((x) => x.score != null).map((x) => x.score as number);
  const average = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null;

  const chartCard = (
    <Card style={styles.chartCard}>
      <View style={styles.rowBetween}>
        <Text style={styles.chartTitle}>Score trend</Text>
        {weeks.length > 0 && <Text style={styles.chartMeta}>{weeks[weekIndex]?.rangeLabel}</Text>}
      </View>

      {weeks.length === 0 ? (
        <Text style={styles.chartEmpty}>No scored check-ins yet.</Text>
      ) : (
        <View onLayout={(e) => setChartWidth(Math.floor(e.nativeEvent.layout.width))}>
          {chartWidth > 0 && (
            <ScrollView
              ref={scrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={onWeekScrollEnd}
            >
              {weeks.map((w) => (
                <View key={w.key} style={{ width: chartWidth }}>
                  {w.data.length < 2 ? (
                    <Text style={styles.chartEmpty}>Not enough check-ins this week (need 2 or more).</Text>
                  ) : (
                    <LineChart
                      data={{ labels: w.labels, datasets: [{ data: w.data }] }}
                      width={chartWidth}
                      height={vs(180)}
                      withShadow={false}
                      withDots
                      withInnerLines={false}
                      withOuterLines={false}
                      yAxisInterval={1}
                      chartConfig={{
                        backgroundGradientFrom: colors.surface,
                        backgroundGradientTo: colors.surface,
                        decimalPlaces: 0,
                        color: (opacity = 1) => `rgba(30, 72, 84, ${opacity})`,
                        labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
                        propsForDots: { r: "4", strokeWidth: "2", stroke: colors.brand },
                      }}
                      style={styles.chart}
                    />
                  )}
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      )}

      {weeks.length > 1 && <Text style={styles.swipeHint}>Swipe ← for earlier weeks</Text>}

      {scores.length > 0 && (
        <View style={styles.stats}>
          <Stat label="Check-ins" value={String(items.length)} />
          <View style={styles.statDivider} />
          <Stat label="Average score" value={String(average)} />
        </View>
      )}
    </Card>
  );

  const renderItem = ({ item }: { item: MoodHistoryItemDto }) => {
    const topLabels = (item.labels ?? []).slice(0, 3);
    return (
      <Card
        style={styles.card}
        onPress={() => navigation.navigate("MoodTestResult", { resultId: item.resultId, patientId, patientName })}
      >
        <View style={styles.rowBetween}>
          <Text style={styles.dateText}>{formatDate(item.startTimeUtc)}</Text>
          <View style={styles.scorePill}>
            <Text style={styles.scoreText}>Score {item.score ?? "-"}</Text>
          </View>
        </View>

        {!!item.feedback && (
          <Text numberOfLines={2} style={styles.feedbackText}>
            {item.feedback}
          </Text>
        )}

        {topLabels.length > 0 && (
          <View style={styles.chipsRow}>
            {topLabels.map((l) => (
              <View key={l.label} style={styles.chip}>
                <Text style={styles.chipText}>
                  {l.label} · {Math.round(l.percentage)}%
                </Text>
              </View>
            ))}
          </View>
        )}
      </Card>
    );
  };

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader title="Mood History" leftAction={{ type: "close", onPress: () => navigation.goBack() }} />

      {loading ? (
        <LoadingView message="Loading history…" />
      ) : error ? (
        <EmptyState message="We couldn't load your history." actionLabel="Retry" onAction={loadHistory} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(x) => String(x.resultId)}
          renderItem={renderItem}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View>
              {!!patientName && (
                <Text style={styles.subTitle} numberOfLines={1}>
                  {patientName}
                </Text>
              )}
              {chartCard}
              {planSummary && <PlanMoodInsight summary={planSummary} who={patientId ? "patient" : "you"} />}
              {items.length > 0 && <Text style={styles.listTitle}>Check-ins</Text>}
            </View>
          }
          ListEmptyComponent={<Text style={styles.empty}>No check-ins yet. Your first one will show up here.</Text>}
        />
      )}
    </AppSaveView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },
  subTitle: { fontSize: font.body, fontWeight: weight.bold, color: colors.muted, marginBottom: vs(10) },

  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: s(10) },

  chartCard: { marginBottom: vs(16) },
  chartTitle: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  chartMeta: { fontSize: font.caption, fontWeight: weight.bold, color: colors.muted },
  chartEmpty: { marginTop: vs(10), fontSize: font.small, color: colors.muted, fontStyle: "italic" },
  chart: { marginTop: vs(10), marginLeft: -s(8), borderRadius: radius.md },
  swipeHint: { marginTop: vs(6), fontSize: font.caption, color: colors.subtle, fontWeight: weight.semibold },

  stats: {
    flexDirection: "row",
    marginTop: vs(14),
    paddingTop: vs(12),
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  stat: { flex: 1, alignItems: "center" },
  statDivider: { width: 1, backgroundColor: colors.border },
  statValue: { fontSize: s(20), fontWeight: weight.black, color: colors.brand },
  statLabel: { fontSize: font.caption, color: colors.muted, marginTop: 2 },

  listTitle: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginBottom: vs(8) },
  card: { marginBottom: vs(10), padding: s(14) },
  dateText: { fontSize: font.small, color: colors.muted, flexShrink: 1 },
  scorePill: {
    backgroundColor: colors.brandSoft,
    borderRadius: radius.pill,
    paddingHorizontal: s(10),
    paddingVertical: vs(4),
  },
  scoreText: { fontSize: font.caption, fontWeight: weight.black, color: colors.brand },
  feedbackText: { marginTop: vs(8), fontSize: font.body, lineHeight: s(20), color: colors.inkSoft },

  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: s(8), marginTop: vs(10) },
  chip: { paddingHorizontal: s(10), paddingVertical: vs(5), borderRadius: radius.pill, backgroundColor: colors.surfaceSunken },
  chipText: { fontSize: font.caption, fontWeight: weight.bold, color: colors.inkSoft },

  empty: { textAlign: "center", color: colors.muted, marginTop: vs(24), fontSize: font.body },
});
