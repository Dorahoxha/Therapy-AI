import React, { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, Chip, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import PlanMoodInsight from "components/routine/PlanMoodInsight";
import { DayPlanDto, DayPlanSummaryDto, getPatientDayPlanSummary } from "api/dayPlan";
import { faceFor } from "constants/dayPlan";
import { dateFromKey, friendlyDay } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

const PERIODS = [7, 30, 90] as const;

/** Psychologist view: a patient's daily intentions, steps and evening reflections, next to their check-in score. */
export default function PatientDayPlansScreen({ route }: any) {
  const navigation = useNavigation();
  const patientId: number = route.params.patientId;
  const patientName: string | undefined = route.params.patientName;

  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const [data, setData] = useState<DayPlanSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(false);
      setData(await getPatientDayPlanSummary(patientId, days));
    } catch (e: any) {
      console.log("day plans error:", e?.response?.status);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [patientId, days]);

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

  const renderDay = ({ item }: { item: DayPlanDto }) => {
    const face = faceFor(item.eveningRating);
    const doneCount = item.tasks.filter((t) => t.done).length;
    const dayLabel = friendlyDay(item.date);
    const dateLabel = dateFromKey(item.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

    return (
      <Card style={styles.day}>
        <View style={styles.dayHead}>
          <Text style={styles.dayTitle}>{dayLabel === "Today" || dayLabel === "Tomorrow" ? `${dayLabel} · ${dateLabel}` : dayLabel}</Text>
          <View style={styles.pills}>
            {item.moodScore != null && (
              <View style={styles.pill}>
                <Text style={styles.pillText}>Check-in {item.moodScore}</Text>
              </View>
            )}
            {item.tasks.length > 0 && (
              <View style={[styles.pill, styles.pillMuted]}>
                <Text style={[styles.pillText, styles.pillTextMuted]}>
                  {doneCount}/{item.tasks.length} steps
                </Text>
              </View>
            )}
          </View>
        </View>

        {!!item.intention && <Text style={styles.intention}>“{item.intention}”</Text>}

        {item.tasks.map((t) => (
          <View key={t.id} style={styles.task}>
            <Ionicons
              name={t.done ? "checkmark-circle" : "ellipse-outline"}
              size={s(16)}
              color={t.done ? colors.brandAccent : colors.borderStrong}
            />
            <Text style={[styles.taskText, t.done && styles.taskDone]}>{t.text}</Text>
          </View>
        ))}

        {face ? (
          <View style={styles.reflection}>
            <Text style={styles.reflectionHead}>
              {face.emoji} Evening: {face.label}
            </Text>
            {!!item.eveningNote && <Text style={styles.reflectionNote}>{item.eveningNote}</Text>}
          </View>
        ) : (
          <Text style={styles.noReflection}>No evening reflection</Text>
        )}
      </Card>
    );
  };

  let body: React.ReactNode;
  if (loading) body = <LoadingView message="Loading daily plans…" />;
  else if (error || !data)
    body = (
      <EmptyState
        message="We couldn't load this patient's plans."
        actionLabel="Retry"
        onAction={() => {
          setLoading(true);
          load();
        }}
      />
    );
  else
    body = (
      <FlatList
        data={data.recent}
        keyExtractor={(d) => d.date}
        renderItem={renderDay}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        ListHeaderComponent={
          <View>
            <PlanMoodInsight summary={data} who="patient" />
            {data.recent.length > 0 && <Text style={styles.listTitle}>Days</Text>}
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>The patient has not planned any days in this period.</Text>}
      />
    );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader
        title="Daily plans"
        leftAction={{ type: "back", onPress: () => navigation.goBack() }}
        right={
          <Text style={styles.journalLink} onPress={() => (navigation as any).navigate("PatientJournal", { patientId, patientName })}>
            Journal
          </Text>
        }
      />
      <View style={styles.top}>
        {!!patientName && (
          <Text style={styles.patient} numberOfLines={1}>
            {patientName}
          </Text>
        )}
        <View style={styles.periods}>
          {PERIODS.map((p) => (
            <Chip
              key={p}
              label={`${p} days`}
              active={days === p}
              onPress={() => {
                setLoading(true);
                setDays(p);
              }}
            />
          ))}
        </View>
      </View>
      {body}
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  journalLink: { fontSize: font.small, fontWeight: weight.heavy, color: colors.brandAccent },
  top: { paddingHorizontal: spacing.lg, paddingTop: vs(12) },
  patient: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink, marginBottom: vs(8) },
  periods: { flexDirection: "row", gap: spacing.sm },
  content: { padding: spacing.lg, paddingBottom: vs(40) },
  listTitle: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginBottom: vs(8) },

  day: { marginBottom: vs(10), padding: s(14) },
  dayHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  dayTitle: { fontSize: font.body, fontWeight: weight.heavy, color: colors.ink, flexShrink: 1 },
  pills: { flexDirection: "row", gap: 6 },
  pill: { backgroundColor: colors.brandSoft, borderRadius: radius.pill, paddingHorizontal: s(8), paddingVertical: vs(3) },
  pillMuted: { backgroundColor: colors.surfaceSunken },
  pillText: { fontSize: font.caption, fontWeight: weight.heavy, color: colors.brand },
  pillTextMuted: { color: colors.inkSoft },

  intention: { marginTop: vs(8), fontSize: font.body, fontStyle: "italic", color: colors.inkSoft, lineHeight: s(20) },
  task: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: vs(6) },
  taskText: { flex: 1, fontSize: font.small, color: colors.ink },
  taskDone: { color: colors.muted },

  reflection: { marginTop: vs(10), padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceMuted },
  reflectionHead: { fontSize: font.small, fontWeight: weight.heavy, color: colors.ink },
  reflectionNote: { marginTop: 4, fontSize: font.small, lineHeight: s(18), color: colors.inkSoft },
  noReflection: { marginTop: vs(10), fontSize: font.caption, color: colors.subtle },

  empty: { textAlign: "center", color: colors.muted, marginTop: vs(24), fontSize: font.body },
});
