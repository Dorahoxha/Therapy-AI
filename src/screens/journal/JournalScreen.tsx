import React, { useCallback, useMemo, useState } from "react";
import { RefreshControl, SectionList, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import { JournalListItem, listMyJournal } from "api/journal";
import { chatDayLabel, clockTime, parseServerTime } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

/** The patient's journal: entries grouped by day, newest first, with search and a button to write. */
export default function JournalScreen({ navigation }: any) {
  const [items, setItems] = useState<JournalListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");

  const load = useCallback(async (q?: string) => {
    try {
      setError(false);
      setItems(await listMyJournal(q?.trim() || undefined));
    } catch (e: any) {
      console.log("journal error:", e?.response?.status);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(search);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [load])
  );

  const refresh = async () => {
    setRefreshing(true);
    await load(search);
    setRefreshing(false);
  };

  const sections = useMemo(() => {
    const map = new Map<string, JournalListItem[]>();
    for (const it of items) {
      const label = chatDayLabel(parseServerTime(it.createdAt));
      map.set(label, [...(map.get(label) ?? []), it]);
    }
    return [...map.entries()].map(([title, data]) => ({ title, data }));
  }, [items]);

  const write = () => navigation.navigate("JournalEntry", {});

  let body: React.ReactNode;
  if (loading) body = <LoadingView message="Loading your journal…" />;
  else if (error && items.length === 0)
    body = (
      <EmptyState
        message="We couldn't load your journal."
        actionLabel="Retry"
        onAction={() => {
          setLoading(true);
          load(search);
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
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        renderSectionHeader={({ section }) => <Text style={styles.day}>{section.title}</Text>}
        renderItem={({ item }) => (
          <Card style={styles.card} onPress={() => navigation.navigate("JournalEntry", { id: item.id })}>
            <View style={styles.cardTop}>
              <Text style={styles.mood}>{item.moodEmoji ?? "📝"}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.title} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.time}>{clockTime(parseServerTime(item.createdAt))}</Text>
              </View>
              {item.isShared && (
                <View style={styles.shared}>
                  <Ionicons name="eye-outline" size={s(12)} color={colors.brand} />
                  <Text style={styles.sharedText}>Shared</Text>
                </View>
              )}
            </View>
            <Text style={styles.preview} numberOfLines={2}>
              {item.preview}
            </Text>
            {item.tags.length > 0 && (
              <View style={styles.tags}>
                {item.tags.map((t) => (
                  <Text key={t} style={styles.tag}>
                    #{t}
                  </Text>
                ))}
              </View>
            )}
          </Card>
        )}
        ListEmptyComponent={
          search.trim() ? (
            <Text style={styles.noResults}>No entries match “{search.trim()}”.</Text>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="book-outline" size={s(46)} color={colors.borderStrong} />
              <Text style={styles.emptyTitle}>Your journal is empty</Text>
              <Text style={styles.emptyText}>
                Writing things down can make them lighter. Entries are private unless you choose to share one.
              </Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={write}>
                <Text style={styles.emptyBtnText}>Write your first entry</Text>
              </TouchableOpacity>
            </View>
          )
        }
      />
    );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader
        title="Journal"
        leftAction={{ type: "back", onPress: () => navigation.goBack() }}
        right={
          <TouchableOpacity onPress={write} hitSlop={10} accessibilityLabel="New entry">
            <Ionicons name="create-outline" size={s(22)} color={colors.brand} />
          </TouchableOpacity>
        }
      />

      {(items.length > 0 || search) && !loading && (
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={s(16)} color={colors.subtle} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => load(search)}
            placeholder="Search your entries"
            placeholderTextColor={colors.subtle}
            style={styles.search}
            returnKeyType="search"
          />
          {!!search && (
            <TouchableOpacity
              onPress={() => {
                setSearch("");
                load("");
              }}
              hitSlop={10}
            >
              <Ionicons name="close-circle" size={s(16)} color={colors.subtle} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {body}

      {items.length > 0 && (
        <TouchableOpacity style={styles.fab} onPress={write} activeOpacity={0.9} accessibilityLabel="Write a new entry">
          <Ionicons name="add" size={s(22)} color="#fff" />
          <Text style={styles.fabText}>Write</Text>
        </TouchableOpacity>
      )}
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.lg, paddingBottom: vs(90), flexGrow: 1 },

  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginTop: vs(12),
    paddingHorizontal: spacing.md,
    height: s(42),
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  search: { flex: 1, fontSize: font.body, color: colors.ink, paddingVertical: 0 },

  day: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginTop: vs(16), marginBottom: vs(8) },
  card: { marginBottom: vs(10), padding: s(14) },
  cardTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  mood: { fontSize: s(24) },
  title: { fontSize: font.body + 1, fontWeight: weight.heavy, color: colors.ink },
  time: { fontSize: font.caption, color: colors.subtle, marginTop: 1 },
  shared: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.brandSoft,
    borderRadius: radius.pill,
    paddingHorizontal: s(8),
    paddingVertical: vs(3),
  },
  sharedText: { fontSize: font.caption, fontWeight: weight.bold, color: colors.brand },
  preview: { marginTop: vs(8), fontSize: font.small, lineHeight: s(19), color: colors.inkSoft },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: vs(8) },
  tag: { fontSize: font.caption, fontWeight: weight.bold, color: colors.brandAccent },

  noResults: { textAlign: "center", color: colors.muted, marginTop: vs(30), fontSize: font.body },
  empty: { alignItems: "center", paddingVertical: vs(50), paddingHorizontal: spacing.lg },
  emptyTitle: { marginTop: vs(10), fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  emptyText: { marginTop: 6, fontSize: font.body, lineHeight: s(20), color: colors.muted, textAlign: "center" },
  emptyBtn: { marginTop: vs(18), backgroundColor: colors.brand, borderRadius: radius.pill, paddingHorizontal: s(20), paddingVertical: vs(11) },
  emptyBtnText: { color: "#fff", fontWeight: weight.bold, fontSize: font.body },

  fab: {
    position: "absolute",
    right: spacing.lg,
    bottom: vs(18),
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.brand,
    borderRadius: radius.pill,
    paddingHorizontal: s(18),
    paddingVertical: vs(12),
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  fabText: { color: "#fff", fontWeight: weight.bold, fontSize: font.body },
});
