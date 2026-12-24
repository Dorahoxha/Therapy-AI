import React, { useCallback, useMemo, useState } from "react";
import { RefreshControl, SectionList, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import { AuditEntry, getAuditLog } from "api/care";
import { chatDayLabel, clockTime, localDateKey, parseServerTime } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

const ICON: Record<string, React.ComponentProps<typeof Ionicons>["name"]> = {
  Create: "add-circle-outline",
  Update: "create-outline",
  Delete: "trash-outline",
  Login: "log-in-outline",
  Logout: "log-out-outline",
  Other: "ellipse-outline",
};

/** Who did what in the admin area (accounts, assignments, resets), newest first. Read-only. */
export default function AdminActivityScreen({ navigation }: any) {
  const [items, setItems] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(false);
      setItems(await getAuditLog(200));
    } catch {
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

  const sections = useMemo(() => {
    const map = new Map<string, { title: string; data: AuditEntry[] }>();
    for (const a of items) {
      const d = parseServerTime(a.at);
      const key = localDateKey(d);
      if (!map.has(key)) map.set(key, { title: chatDayLabel(d), data: [] });
      map.get(key)!.data.push(a);
    }
    return [...map.values()];
  }, [items]);

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader title="Activity log" leftAction={{ type: "back", onPress: () => navigation.goBack() }} />
      {loading ? (
        <LoadingView />
      ) : error ? (
        <EmptyState message="We couldn't load the activity." actionLabel="Retry" onAction={load} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(a) => String(a.id)}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={styles.list}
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
          ListHeaderComponent={<Text style={styles.lead}>Every account change, assignment and password reset is recorded here.</Text>}
          renderSectionHeader={({ section }) => <Text style={styles.day}>{section.title}</Text>}
          renderItem={({ item }) => (
            <Card style={styles.row}>
              <View style={styles.icon}>
                <Ionicons name={ICON[item.action] ?? "ellipse-outline"} size={s(17)} color={colors.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.desc}>{item.description ?? item.action}</Text>
                <Text style={styles.meta}>
                  {item.actor} · {clockTime(parseServerTime(item.at))}
                  {item.target ? ` · ${item.target}` : ""}
                </Text>
              </View>
            </Card>
          )}
          ListEmptyComponent={<Text style={styles.empty}>Nothing recorded yet.</Text>}
        />
      )}
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  list: { padding: spacing.lg, paddingBottom: vs(40), flexGrow: 1 },
  lead: { fontSize: font.small, color: colors.muted, lineHeight: s(18) },
  day: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginTop: vs(14), marginBottom: vs(8) },
  row: { flexDirection: "row", gap: spacing.md, marginBottom: vs(6), padding: s(12) },
  icon: { width: s(32), height: s(32), borderRadius: radius.md, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  desc: { fontSize: font.body, color: colors.ink, lineHeight: s(20) },
  meta: { marginTop: 2, fontSize: font.caption, color: colors.muted },
  empty: { textAlign: "center", color: colors.muted, fontSize: font.body, marginTop: vs(30) },
});
