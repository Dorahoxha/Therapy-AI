import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  BackHandler,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import API from "api/axios";
import { notificationEvents } from "utils/notificationEvents";
import { clockTime, parseServerTime } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

type Kind = "general" | "chat" | "created" | "updated" | "cancelled" | "critical" | "announcement";
type Level = "normal" | "important" | "critical";

type Notification = {
  id: number;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: Date;
  kind: Kind;
  level: Level;
  relatedEntityType?: string | null;
  relatedEntityId?: number | null;
};

const KINDS: Kind[] = ["general", "chat", "created", "updated", "cancelled", "critical", "announcement"];
const LEVELS: Level[] = ["normal", "important", "critical"];

// The server sends enums as numbers or names depending on its settings; accept both.
function toKind(raw: unknown): Kind {
  if (typeof raw === "number") return KINDS[raw] ?? "general";
  const t = String(raw ?? "").toLowerCase();
  if (t.includes("cancel")) return "cancelled";
  if (t.includes("updated")) return "updated";
  if (t.includes("created")) return "created";
  if (t.includes("critical")) return "critical";
  if (t.includes("chat")) return "chat";
  if (t.includes("announcement")) return "announcement";
  return "general";
}
function toLevel(raw: unknown): Level {
  if (typeof raw === "number") return LEVELS[raw] ?? "normal";
  const t = String(raw ?? "").toLowerCase();
  return t === "critical" ? "critical" : t === "important" ? "important" : "normal";
}

function normalize(n: any): Notification {
  return {
    id: n.id ?? n.Id,
    title: n.title ?? n.Title ?? "",
    body: n.body ?? n.Body ?? "",
    isRead: !!(n.isRead ?? n.IsRead),
    createdAt: parseServerTime(n.createdAt ?? n.CreatedAt),
    kind: toKind(n.notificationType ?? n.NotificationType),
    level: toLevel(n.severity ?? n.Severity),
    relatedEntityType: n.relatedEntityType ?? n.RelatedEntityType,
    relatedEntityId: n.relatedEntityId ?? n.RelatedEntityId,
  };
}

/** Schedule changes and critical alerts matter more than the rest. */
const isImportant = (n: Notification) =>
  n.kind === "updated" || n.kind === "cancelled" || n.kind === "critical" || n.level !== "normal";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

/** Accent colour and icon per notification: amber = rescheduled, red = cancelled or critical, teal = the rest. */
function look(n: Notification): { icon: IconName; fg: string; bg: string } {
  if (n.kind === "cancelled") return { icon: "close-circle", fg: colors.dangerStrong, bg: colors.dangerSoft };
  if (n.kind === "critical" || n.level === "critical") return { icon: "alert-circle", fg: colors.dangerStrong, bg: colors.dangerSoft };
  if (n.kind === "updated") return { icon: "calendar", fg: "#b45309", bg: colors.warningSoft };
  if (n.level === "important") return { icon: "alert-circle", fg: "#b45309", bg: colors.warningSoft };
  if (n.kind === "created") return { icon: "calendar-outline", fg: colors.brand, bg: colors.brandSoft };
  if (n.kind === "chat") return { icon: "chatbubble-ellipses-outline", fg: colors.brand, bg: colors.brandSoft };
  return { icon: "notifications-outline", fg: colors.brand, bg: colors.brandSoft };
}

const ATTENTION = "Needs attention";
const MAX_ATTENTION = 3;

function groupOf(d: Date): string {
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((startOf(new Date()) - startOf(d)) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return "This week";
  return "Earlier";
}
const GROUP_ORDER = [ATTENTION, "Today", "Yesterday", "This week", "Earlier"];

/** Right-hand stamp: the time today, "Fri" within the week, otherwise "21 Jan". */
function whenLabel(d: Date) {
  if (isNaN(d.getTime())) return "";
  const group = groupOf(d);
  if (group === "Today" || group === "Yesterday") return clockTime(d);
  if (group === "This week") return d.toLocaleDateString("en-GB", { weekday: "short" }) + " " + clockTime(d);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** The signed-in user's notifications (patients and psychologists share this screen). */
export default function NotificationsScreen() {
  const navigation = useNavigation<any>();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const selecting = selected.size > 0;

  const load = useCallback(async () => {
    try {
      setError(false);
      const res = await API.get("/notifications/getMyNotifications");
      const list: any[] = Array.isArray(res.data) ? res.data : [];
      setItems(list.map(normalize).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()));
    } catch (e: any) {
      console.log("notifications error:", e?.response?.status);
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

  // Android back button leaves selection mode first
  useEffect(() => {
    if (!selecting) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setSelected(new Set());
      return true;
    });
    return () => sub.remove();
  }, [selecting]);

  /* ---------- actions ---------- */

  const markRead = async (n: Notification) => {
    if (n.isRead) return;
    setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
    try {
      await API.post(`/notifications/${n.id}/read`, {});
      notificationEvents.emit(); // updates the bell badge
    } catch {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: false } : x)));
    }
  };

  const markManyRead = async (ids: number[]) => {
    const unread = items.filter((n) => ids.includes(n.id) && !n.isRead);
    if (unread.length === 0) return;
    setItems((prev) => prev.map((n) => (ids.includes(n.id) ? { ...n, isRead: true } : n)));
    await Promise.allSettled(unread.map((n) => API.post(`/notifications/${n.id}/read`, {})));
    notificationEvents.emit();
  };

  const deleteMany = (ids: number[]) => {
    const count = ids.length;
    Alert.alert(
      count === 1 ? "Delete notification?" : `Delete ${count} notifications?`,
      "This removes them from your list.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const results = await Promise.allSettled(ids.map((id) => API.delete(`/notifications/${id}`)));
            const gone = new Set(ids.filter((_, i) => results[i].status === "fulfilled"));
            setItems((prev) => prev.filter((n) => !gone.has(n.id)));
            setSelected(new Set());
            notificationEvents.emit();
            if (gone.size < count) Alert.alert("Some could not be deleted", "Please try those again.");
          },
        },
      ]
    );
  };

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const openAppointment = (n: Notification) => {
    markRead(n);
    // Only the patient app has a session page; the psychologist keeps their own calendar.
    if (n.relatedEntityId && navigation.getState()?.routeNames?.includes("PatientAppointmentDetails")) {
      navigation.navigate("PatientAppointmentDetails", { appointmentId: n.relatedEntityId });
    }
  };

  /* ---------- derived ---------- */

  const unreadCount = items.filter((n) => !n.isRead).length;

  // Only the few newest important ones are pinned; older ones sit in their time group (still marked).
  const attentionIds = useMemo(
    () => new Set(items.filter((n) => isImportant(n) && !n.isRead).slice(0, MAX_ATTENTION).map((n) => n.id)),
    [items]
  );

  const sections = useMemo(() => {
    const groups = new Map<string, Notification[]>();
    for (const n of items) {
      const key = attentionIds.has(n.id) ? ATTENTION : groupOf(n.createdAt);
      groups.set(key, [...(groups.get(key) ?? []), n]);
    }
    return GROUP_ORDER.filter((k) => groups.has(k)).map((k) => ({ title: k, data: groups.get(k)! }));
  }, [items, attentionIds]);

  /* ---------- rendering ---------- */

  const renderItem = ({ item }: { item: Notification }) => {
    const important = isImportant(item);
    const { icon, fg, bg } = look(item);
    const isSelected = selected.has(item.id);
    const hasSessionPage = navigation.getState()?.routeNames?.includes("PatientAppointmentDetails");
    const canOpen = item.relatedEntityType === "Appointment" && !!item.relatedEntityId && !selecting && hasSessionPage;
    const accent = important && !item.isRead; // coloured edge for unread schedule changes

    return (
      <Card
        style={[styles.card, isSelected && styles.selectedCard]}
        onPress={() => (selecting ? toggle(item.id) : markRead(item))}
        onLongPress={() => !selecting && toggle(item.id)}
      >
        {accent && <View style={[styles.edge, { backgroundColor: fg }]} />}

        <View style={styles.lead}>
          {selecting ? (
            <View style={[styles.check, isSelected && styles.checkOn]}>
              {isSelected && <Ionicons name="checkmark" size={s(15)} color="#fff" />}
            </View>
          ) : (
            <View style={[styles.icon, { backgroundColor: item.isRead && !important ? colors.surfaceSunken : bg }]}>
              <Ionicons name={icon} size={s(19)} color={item.isRead && !important ? colors.subtle : fg} />
            </View>
          )}
        </View>

        <View style={styles.texts}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, !item.isRead && styles.titleUnread]} numberOfLines={1}>
              {item.title || "Notification"}
            </Text>
            <Text style={styles.time}>{whenLabel(item.createdAt)}</Text>
          </View>
          {!!item.body && (
            <Text style={[styles.body, item.isRead && styles.bodyRead]} numberOfLines={3}>
              {item.body}
            </Text>
          )}
          {canOpen && (
            <TouchableOpacity style={styles.action} onPress={() => openAppointment(item)} hitSlop={8}>
              <Text style={[styles.actionText, { color: fg }]}>View session</Text>
              <Ionicons name="arrow-forward" size={s(13)} color={fg} />
            </TouchableOpacity>
          )}
        </View>

        {!item.isRead && !selecting && <View style={[styles.dot, { backgroundColor: accent ? fg : colors.brandAccent }]} />}
      </Card>
    );
  };

  let body: React.ReactNode;
  if (loading) {
    body = <LoadingView message="Loading notifications…" />;
  } else if (error && items.length === 0) {
    body = (
      <EmptyState
        message="We couldn't load your notifications."
        actionLabel="Retry"
        onAction={() => {
          setLoading(true);
          load();
        }}
      />
    );
  } else {
    body = (
      <SectionList
        sections={sections}
        keyExtractor={(n) => String(n.id)}
        renderItem={renderItem}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={[styles.list, selecting && { paddingBottom: vs(110) }]}
        showsVerticalScrollIndicator={false}
        extraData={selected}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        renderSectionHeader={({ section }) =>
          section.title === ATTENTION ? (
            <View style={styles.attentionHeader}>
              <Ionicons name="alert-circle" size={s(16)} color={colors.warning} />
              <Text style={styles.attentionText}>{ATTENTION}</Text>
            </View>
          ) : (
            <Text style={styles.sectionTitle}>{section.title}</Text>
          )
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="notifications-off-outline" size={s(48)} color={colors.borderStrong} />
            <Text style={styles.emptyTitle}>You're all caught up</Text>
            <Text style={styles.emptyText}>New notifications will show up here.</Text>
          </View>
        }
      />
    );
  }

  const allSelected = items.length > 0 && selected.size === items.length;

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      {selecting ? (
        <ScreenHeader
          title={`${selected.size} selected`}
          leftAction={{ type: "close", onPress: () => setSelected(new Set()) }}
          right={
            <TouchableOpacity
              onPress={() => setSelected(allSelected ? new Set() : new Set(items.map((n) => n.id)))}
              hitSlop={10}
            >
              <Text style={styles.link}>{allSelected ? "None" : "All"}</Text>
            </TouchableOpacity>
          }
        />
      ) : (
        <ScreenHeader
          title="Notifications"
          leftAction={{ type: "back", onPress: () => navigation.goBack() }}
          right={
            items.length > 0 ? (
              <TouchableOpacity onPress={() => setSelected(new Set([items[0].id]))} hitSlop={10}>
                <Text style={styles.link}>Select</Text>
              </TouchableOpacity>
            ) : undefined
          }
        />
      )}

      {!loading && !error && items.length > 0 && !selecting && (
        <View style={styles.summaryRow}>
          <Text style={styles.summary}>{unreadCount > 0 ? `${unreadCount} unread` : "All read"}</Text>
          {unreadCount > 0 && (
            <TouchableOpacity onPress={() => markManyRead(items.map((n) => n.id))} hitSlop={10}>
              <Text style={styles.link}>Mark all read</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {body}

      {selecting && (
        <View style={styles.bulkBar}>
          <TouchableOpacity
            style={[styles.bulkBtn, styles.bulkRead]}
            onPress={() => {
              markManyRead([...selected]);
              setSelected(new Set());
            }}
            activeOpacity={0.85}
          >
            <Ionicons name="checkmark-done" size={s(18)} color={colors.brand} />
            <Text style={[styles.bulkText, { color: colors.brand }]}>Mark read</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.bulkBtn, styles.bulkDelete]} onPress={() => deleteMany([...selected])} activeOpacity={0.85}>
            <Ionicons name="trash-outline" size={s(18)} color="#fff" />
            <Text style={[styles.bulkText, { color: "#fff" }]}>Delete ({selected.size})</Text>
          </TouchableOpacity>
        </View>
      )}
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  link: { fontSize: font.small, fontWeight: weight.heavy, color: colors.brandAccent },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: vs(12),
  },
  summary: { fontSize: font.small, color: colors.muted, fontWeight: weight.semibold },
  list: { padding: spacing.lg, paddingBottom: vs(40), flexGrow: 1 },

  sectionTitle: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginTop: vs(10), marginBottom: vs(8) },
  attentionHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: vs(6), marginBottom: vs(8) },
  attentionText: { fontSize: font.small, fontWeight: weight.black, color: "#b45309" },

  card: { flexDirection: "row", alignItems: "flex-start", marginBottom: vs(8), paddingVertical: s(13), paddingHorizontal: s(12), overflow: "hidden" },
  selectedCard: { borderColor: colors.brand, borderWidth: 2, backgroundColor: colors.brandSoft },
  edge: { position: "absolute", left: 0, top: 0, bottom: 0, width: s(4) },
  lead: { width: s(40), alignItems: "center", marginRight: spacing.md },
  icon: { width: s(38), height: s(38), borderRadius: s(13), alignItems: "center", justifyContent: "center" },
  check: {
    width: s(24),
    height: s(24),
    borderRadius: s(12),
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    marginTop: s(7),
  },
  checkOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  texts: { flex: 1 },
  titleRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: spacing.sm },
  title: { flex: 1, fontSize: font.body, color: colors.inkSoft },
  titleUnread: { fontWeight: weight.heavy, color: colors.ink },
  time: { fontSize: font.caption, color: colors.subtle },
  body: { marginTop: 3, fontSize: font.small, lineHeight: s(19), color: colors.inkSoft },
  bodyRead: { color: colors.muted },
  dot: { width: s(8), height: s(8), borderRadius: s(4), marginLeft: spacing.sm, marginTop: s(6) },
  action: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 4, marginTop: vs(8) },
  actionText: { fontSize: font.small, fontWeight: weight.black },

  bulkBar: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  bulkBtn: {
    flex: 1,
    height: vs(48),
    borderRadius: radius.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  bulkRead: { backgroundColor: colors.brandSoft },
  bulkDelete: { backgroundColor: colors.dangerStrong },
  bulkText: { fontSize: font.body, fontWeight: weight.bold },

  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: vs(80) },
  emptyTitle: { marginTop: vs(12), fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  emptyText: { marginTop: 4, fontSize: font.body, color: colors.muted },
});
