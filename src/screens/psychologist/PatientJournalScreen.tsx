import React, { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import { getPatientSharedJournal, JournalEntry } from "api/journal";
import { chatDayLabel, clockTime, parseServerTime } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

/** Psychologist view: only the journal entries the patient chose to share. */
export default function PatientJournalScreen({ route }: any) {
  const navigation = useNavigation();
  const patientId: number = route.params.patientId;
  const patientName: string | undefined = route.params.patientName;

  const [items, setItems] = useState<JournalEntry[]>([]);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(false);
      setItems(await getPatientSharedJournal(patientId));
    } catch (e: any) {
      console.log("shared journal error:", e?.response?.status);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const toggle = (id: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  let body: React.ReactNode;
  if (loading) body = <LoadingView message="Loading shared entries…" />;
  else if (error)
    body = (
      <EmptyState
        message="We couldn't load the shared entries."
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
        data={items}
        keyExtractor={(x) => String(x.id)}
        contentContainerStyle={styles.content}
        extraData={open}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
            tintColor={colors.brand}
          />
        }
        ListHeaderComponent={
          <View style={styles.note}>
            <Ionicons name="lock-closed-outline" size={s(16)} color={colors.brand} />
            <Text style={styles.noteText}>
              The journal is private. You only see the entries {patientName ?? "the patient"} chose to share.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const created = parseServerTime(item.createdAt);
          const expanded = open.has(item.id);
          return (
            <Card style={styles.card} onPress={() => toggle(item.id)}>
              <View style={styles.top}>
                <Text style={styles.mood}>{item.moodEmoji ?? "📝"}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.time}>
                    {chatDayLabel(created)} · {clockTime(created)}
                  </Text>
                </View>
              </View>
              <Text style={styles.text} numberOfLines={expanded ? undefined : 4}>
                {item.content}
              </Text>
              {item.content.length > 220 && (
                <TouchableOpacity onPress={() => toggle(item.id)}>
                  <Text style={styles.more}>{expanded ? "Show less" : "...more"}</Text>
                </TouchableOpacity>
              )}
              {item.tags.length > 0 && <Text style={styles.tags}>{item.tags.map((t) => `#${t}`).join("  ")}</Text>}
            </Card>
          );
        }}
        ListEmptyComponent={<Text style={styles.empty}>No shared entries yet.</Text>}
      />
    );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader title="Shared journal" leftAction={{ type: "back", onPress: () => navigation.goBack() }} />
      {!!patientName && <Text style={styles.patient}>{patientName}</Text>}
      {body}
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  patient: { paddingHorizontal: spacing.lg, paddingTop: vs(12), fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  content: { padding: spacing.lg, paddingBottom: vs(40), flexGrow: 1 },
  note: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    marginBottom: vs(12),
  },
  noteText: { flex: 1, fontSize: font.small, lineHeight: s(18), color: colors.inkSoft },
  card: { marginBottom: vs(10), padding: s(14) },
  top: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  mood: { fontSize: s(24) },
  title: { fontSize: font.body + 1, fontWeight: weight.heavy, color: colors.ink },
  time: { fontSize: font.caption, color: colors.subtle, marginTop: 1 },
  text: { marginTop: vs(10), fontSize: font.body, lineHeight: s(21), color: colors.inkSoft },
  more: { marginTop: 4, fontSize: font.small, fontWeight: weight.bold, color: colors.brandAccent },
  tags: { marginTop: vs(8), fontSize: font.caption, fontWeight: weight.bold, color: colors.brandAccent },
  empty: { textAlign: "center", color: colors.muted, marginTop: vs(30), fontSize: font.body },
});
