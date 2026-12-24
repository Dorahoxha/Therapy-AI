import React, { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import { getMyMindfulProgress, MyProgressDto } from "api/dto/mindfulness";
import { colors, font, radius, spacing, weight } from "styles/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

/** The patient's mindfulness progress: sessions, minutes, streak and what they practise most. */
export default function MindfulnessProgressScreen() {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<MyProgressDto | null>(null);

  const load = useCallback(async () => {
    try {
      setError(false);
      setData(await getMyMindfulProgress());
    } catch (e: any) {
      console.log("progress error:", e?.response?.status);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  // reload whenever the page is opened, so a session finished a minute ago is counted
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

  const categories = Object.entries(data?.completedByCategory ?? {}).sort((a, b) => b[1] - a[1]);
  const top = categories[0]?.[1] ?? 1;

  let body: React.ReactNode;
  if (loading) {
    body = <LoadingView message="Loading your progress…" />;
  } else if (error || !data) {
    body = (
      <EmptyState
        message="We couldn't load your progress."
        actionLabel="Retry"
        onAction={() => {
          setLoading(true);
          load();
        }}
      />
    );
  } else {
    body = (
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
      >
        <Card style={styles.streak}>
          <View style={styles.streakIcon}>
            <Ionicons name="flame" size={s(26)} color={colors.brandAccent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.streakValue}>
              {data.currentStreakDays} {data.currentStreakDays === 1 ? "day" : "days"}
            </Text>
            <Text style={styles.streakLabel}>
              {data.currentStreakDays > 0 ? "Current streak · keep it going" : "Start a session today to begin a streak"}
            </Text>
          </View>
          <View style={styles.best}>
            <Text style={styles.bestValue}>{data.bestStreakDays}</Text>
            <Text style={styles.bestLabel}>best</Text>
          </View>
        </Card>

        <View style={styles.grid}>
          <Kpi icon="checkmark-circle-outline" label="Completed" value={String(data.completedSessions)} />
          <Kpi icon="albums-outline" label="Started" value={String(data.totalSessions)} />
          <Kpi icon="time-outline" label="Minutes" value={String(data.totalMinutesCompleted)} />
        </View>

        <Card>
          <Text style={styles.cardTitle}>Completed by category</Text>
          {categories.length === 0 ? (
            <Text style={styles.muted}>No completed sessions yet. Finish an exercise and it will show up here.</Text>
          ) : (
            categories.map(([name, count]) => (
              <View key={name} style={styles.catRow}>
                <View style={styles.catTop}>
                  <Text style={styles.catName}>{name}</Text>
                  <Text style={styles.catCount}>{count}</Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${Math.max(8, (count / top) * 100)}%` }]} />
                </View>
              </View>
            ))
          )}
        </Card>
      </ScrollView>
    );
  }

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader title="My Progress" leftAction={{ type: "back", onPress: () => navigation.goBack() }} />
      {body}
    </AppSaveView>
  );
}

function Kpi({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <View style={styles.kpi}>
      <Ionicons name={icon} size={s(20)} color={colors.brand} />
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },

  streak: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: vs(12), backgroundColor: colors.brandSoft, borderColor: "#D3E6EC" },
  streakIcon: {
    width: s(48),
    height: s(48),
    borderRadius: s(16),
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  streakValue: { fontSize: s(24), fontWeight: weight.black, color: colors.brand },
  streakLabel: { fontSize: font.small, color: colors.inkSoft, marginTop: 1 },
  best: { alignItems: "center", paddingLeft: spacing.md, borderLeftWidth: 1, borderLeftColor: "#D3E6EC" },
  bestValue: { fontSize: s(20), fontWeight: weight.black, color: colors.brand },
  bestLabel: { fontSize: font.caption, color: colors.muted },

  grid: { flexDirection: "row", gap: spacing.sm + 2, marginBottom: vs(12) },
  kpi: {
    flex: 1,
    alignItems: "center",
    gap: 2,
    paddingVertical: vs(14),
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  kpiValue: { marginTop: vs(4), fontSize: s(22), fontWeight: weight.black, color: colors.ink },
  kpiLabel: { fontSize: font.caption, color: colors.muted },

  cardTitle: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink, marginBottom: vs(10) },
  muted: { color: colors.muted, fontSize: font.body, lineHeight: s(20) },
  catRow: { marginBottom: vs(12) },
  catTop: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  catName: { fontSize: font.body, fontWeight: weight.semibold, color: colors.inkSoft },
  catCount: { fontSize: font.body, fontWeight: weight.black, color: colors.ink },
  track: { height: vs(8), borderRadius: 99, backgroundColor: colors.surfaceSunken, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 99, backgroundColor: colors.brandAccent },
});
