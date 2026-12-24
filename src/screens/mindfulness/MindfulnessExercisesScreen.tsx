import React, { useCallback, useMemo, useState } from "react";
import { FlatList, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, Chip, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import ExerciseArt from "components/mindfulness/ExerciseArt";
import { getMindfulnessExercises, MindfulnessExerciseListDto } from "api/dto/mindfulness";
import { CATEGORIES, categoryLabel, isAudio } from "constants/mindfulness";
import { colors, font, radius, spacing, weight } from "styles/theme";

/** Published guided exercises, filterable by category, with shortcuts to progress and past sessions. */
export default function MindfulnessExercisesScreen({ navigation }: any) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [items, setItems] = useState<MindfulnessExerciseListDto[]>([]);
  const [cat, setCat] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(false);
      setItems(await getMindfulnessExercises());
    } catch (e: any) {
      console.log("exercises error:", e?.response?.status);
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

  // only show filters for categories that have exercises
  const available = useMemo(() => CATEGORIES.filter((c) => items.some((i) => i.category === c.key)), [items]);
  const filtered = useMemo(() => (cat ? items.filter((x) => x.category === cat) : items), [items, cat]);

  const header = (
    <View>
      <Text style={styles.lead}>Short guided sessions for calm, focus and better sleep.</Text>

      <View style={styles.shortcuts}>
        <Shortcut icon="trophy-outline" label="My progress" onPress={() => navigation.navigate("MindfulnessProgress")} />
        <Shortcut icon="time-outline" label="My sessions" onPress={() => navigation.navigate("MindfulnessMySessions")} />
      </View>

      {available.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="All" active={!cat} onPress={() => setCat(null)} />
          {available.map((c) => (
            <Chip key={c.key} label={c.label} active={cat === c.key} onPress={() => setCat(c.key)} />
          ))}
        </ScrollView>
      )}
    </View>
  );

  let body: React.ReactNode;
  if (loading) body = <LoadingView message="Loading exercises…" />;
  else if (error && items.length === 0)
    body = (
      <EmptyState
        message="We couldn't load the exercises."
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
        data={filtered}
        keyExtractor={(x) => String(x.id)}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="leaf-outline" size={s(44)} color={colors.borderStrong} />
            <Text style={styles.emptyTitle}>No exercises yet</Text>
            <Text style={styles.emptyText}>Your psychologist will add guided exercises here soon.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Card style={styles.card} onPress={() => navigation.navigate("MindfulnessExerciseDetails", { id: item.id })}>
            <ExerciseArt category={item.category} thumbnailUrl={item.thumbnailUrl} iconSize={s(30)} style={styles.art} />
            <View style={styles.cardBody}>
              <Text style={styles.cardTitle} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={styles.meta}>
                {categoryLabel(item.category)} · {item.level}
              </Text>
              <View style={styles.duration}>
                <Ionicons name={isAudio(item.mediaType) ? "headset-outline" : "play-circle-outline"} size={s(14)} color={colors.brandAccent} />
                <Text style={styles.durationText}>{item.durationInMinutes} min</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={s(18)} color={colors.subtle} />
          </Card>
        )}
      />
    );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader title="Mindfulness" leftAction={{ type: "back", onPress: () => navigation.goBack() }} />
      {body}
    </AppSaveView>
  );
}

function Shortcut({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>["name"]; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.shortcut} onPress={onPress} activeOpacity={0.85}>
      <Ionicons name={icon} size={s(18)} color={colors.brand} />
      <Text style={styles.shortcutText}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40), flexGrow: 1 },
  lead: { fontSize: font.body, color: colors.muted, lineHeight: s(20) },

  shortcuts: { flexDirection: "row", gap: spacing.md, marginTop: vs(14) },
  shortcut: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: vs(11),
    borderRadius: radius.lg,
    backgroundColor: colors.brandSoft,
  },
  shortcutText: { fontSize: font.body, fontWeight: weight.bold, color: colors.brand },

  chips: { gap: spacing.sm, paddingVertical: vs(14) },

  card: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: vs(10), padding: s(10) },
  art: { width: s(84), height: s(84), borderRadius: radius.md },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: font.title - 1, fontWeight: weight.heavy, color: colors.ink },
  meta: { marginTop: 3, fontSize: font.small, color: colors.muted },
  duration: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: vs(6) },
  durationText: { fontSize: font.small, fontWeight: weight.bold, color: colors.brandAccent },

  empty: { alignItems: "center", paddingVertical: vs(50) },
  emptyTitle: { marginTop: vs(10), fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  emptyText: { marginTop: 4, fontSize: font.body, color: colors.muted, textAlign: "center", paddingHorizontal: spacing.xl },
});
