import React, { useCallback, useMemo, useState } from "react";
import { RefreshControl, SectionList, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Badge, Card, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import { getMyMindfulSessions, MindfulSessionListItemDto } from "api/dto/mindfulness";
import { categoryIcon, categoryLabel } from "constants/mindfulness";
import { chatDayLabel, clockTime, parseServerTime } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

const minutes = (sec?: number | null) => (sec ? Math.max(1, Math.round(sec / 60)) : null);

/** Every exercise the patient started, grouped by day, newest first. Tap one to do it again. */
export default function MindfulnessMySessionsScreen({ navigation }: any) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [items, setItems] = useState<MindfulSessionListItemDto[]>([]);

  const load = useCallback(async () => {
    try {
      setError(false);
      setItems(await getMyMindfulSessions());
    } catch (e: any) {
      console.log("sessions error:", e?.response?.status);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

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

  const sections = useMemo(() => {
    const sorted = [...items].sort((a, b) => parseServerTime(b.startedAt).getTime() - parseServerTime(a.startedAt).getTime());
    const map = new Map<string, MindfulSessionListItemDto[]>();
    for (const it of sorted) {
      const label = chatDayLabel(parseServerTime(it.startedAt));
      map.set(label, [...(map.get(label) ?? []), it]);
    }
    return [...map.entries()].map(([title, data]) => ({ title, data }));
  }, [items]);

  const completed = items.filter((i) => i.isCompleted).length;

  let body: React.ReactNode;
  if (loading) body = <LoadingView message="Loading your sessions…" />;
  else if (error && items.length === 0)
    body = (
      <EmptyState
        message="We couldn't load your sessions."
        actionLabel="Retry"
        onAction={() => {
          setLoading(true);
          load();
        }}
      />
    );
  else
    body = (
      <SectionList
        sections={sections}
        keyExtractor={(x) => String(x.id)}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        ListHeaderComponent={
          items.length > 0 ? (
            <Text style={styles.summary}>
              {completed} of {items.length} sessions completed
            </Text>
          ) : null
        }
        renderSectionHeader={({ section }) => <Text style={styles.day}>{section.title}</Text>}
        renderItem={({ item }) => {
          const started = parseServerTime(item.startedAt);
          const mins = minutes(item.actualDurationSeconds);
          return (
            <Card style={styles.card} onPress={() => navigation.navigate("MindfulnessExerciseDetails", { id: item.exerciseId })}>
              <View style={styles.icon}>
                <Ionicons name={categoryIcon(item.category)} size={s(20)} color={colors.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title} numberOfLines={1}>
                  {item.exerciseTitle}
                </Text>
                <Text style={styles.meta}>
                  {categoryLabel(item.category)} · {clockTime(started)}
                  {mins ? ` · ${mins} min` : ""}
                </Text>
              </View>
              <Badge text={item.isCompleted ? "Completed" : "Not finished"} kind={item.isCompleted ? "good" : "neutral"} />
            </Card>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="time-outline" size={s(44)} color={colors.borderStrong} />
            <Text style={styles.emptyTitle}>No sessions yet</Text>
            <Text style={styles.emptyText}>Start an exercise and it will show up here.</Text>
          </View>
        }
      />
    );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader title="My sessions" leftAction={{ type: "back", onPress: () => navigation.goBack() }} />
      {body}
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40), flexGrow: 1 },
  summary: { fontSize: font.small, fontWeight: weight.semibold, color: colors.muted },
  day: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginTop: vs(14), marginBottom: vs(8) },
  card: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: vs(8), padding: s(12) },
  icon: { width: s(40), height: s(40), borderRadius: radius.md, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  title: { fontSize: font.body, fontWeight: weight.heavy, color: colors.ink },
  meta: { marginTop: 2, fontSize: font.small, color: colors.muted },
  empty: { alignItems: "center", paddingVertical: vs(60) },
  emptyTitle: { marginTop: vs(10), fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  emptyText: { marginTop: 4, fontSize: font.body, color: colors.muted },
});
