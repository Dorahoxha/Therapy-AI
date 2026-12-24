import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, Chip, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import API from "api/axios";
import { ChatGroupDto, getChatGroups } from "api/ChatGroup/chatGroup";
import { usePresence } from "context/PresenceContext";
import { PsychologistStackParams } from "navigation/types/navigation";
import { chatDayLabel, clockTime, parseServerTime } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

type NavProps = NativeStackNavigationProp<PsychologistStackParams, "PatientList">;

type Conversation = {
  chatSessionId: number;
  patientId: number;
  patientUserId: number;
  patientName: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
  avatarColor?: string;
  patientAvatarUrl?: string | null;
  chatGroupId?: number | null;
};

type Tab = "all" | "unread" | "groups";

const initialsOf = (name: string) => {
  const p = name.trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] ?? "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
};

/** "14:05" today, "Yesterday", "Fri", "12 Dec" */
function whenLabel(iso: string | null) {
  if (!iso) return "";
  const d = parseServerTime(iso);
  if (isNaN(d.getTime())) return "";
  const day = chatDayLabel(d);
  if (day === "Today") return clockTime(d);
  if (day === "Yesterday") return "Yesterday";
  if (day.startsWith("Last ")) return d.toLocaleDateString("en-GB", { weekday: "short" });
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/**
 * The psychologist's patients as conversations: newest message first, unread filter, and own groups
 * (e.g. "Monday group", "Anxiety") to keep a long list tidy. Tap = chat, the profile icon = patient details.
 */
export default function PatientListScreen() {
  const navigation = useNavigation<NavProps>();
  const { presence, setUserOnline, connection } = usePresence();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [groups, setGroups] = useState<ChatGroupDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [groupFilter, setGroupFilter] = useState<ChatGroupDto | null>(null);

  // group dialogs
  const [nameDialog, setNameDialog] = useState<{ mode: "create" | "rename"; group?: ChatGroupDto } | null>(null);
  const [nameValue, setNameValue] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [assignFor, setAssignFor] = useState<Conversation | null>(null);
  const [assignGroupId, setAssignGroupId] = useState<number | null>(null);

  // add a patient by email
  const [addOpen, setAddOpen] = useState(false);
  const [addEmail, setAddEmail] = useState("");
  const [adding, setAdding] = useState(false);

  const addPatient = async () => {
    const email = addEmail.trim();
    if (!email) return;
    setAdding(true);
    try {
      await API.post("/patients/assign", { email });
      setAddOpen(false);
      setAddEmail("");
      await loadInbox();
      Alert.alert("Patient added", "They are now in your list and you can message them or book a session.");
    } catch (e: any) {
      const msg = typeof e?.response?.data === "string" ? e.response.data : "Please check your connection and try again.";
      Alert.alert("Couldn't add the patient", msg);
    } finally {
      setAdding(false);
    }
  };

  const loadInbox = useCallback(async () => {
    try {
      setError(false);
      const res = await API.get("/chat/my-conversations", { params: { groupId: groupFilter?.id ?? undefined } });
      setConversations(Array.isArray(res.data) ? res.data : []);
    } catch (e: any) {
      console.log("inbox error:", e?.response?.status);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [groupFilter]);

  const loadGroups = useCallback(async () => {
    try {
      setGroups(await getChatGroups());
    } catch (e) {
      console.log("groups error:", e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadInbox();
      loadGroups();
    }, [loadInbox, loadGroups])
  );

  // who is online right now (the dots)
  useEffect(() => {
    if (!connection) return;
    let cancelled = false;
    connection
      .invoke<number[]>("GetOnlineUsers")
      .then((ids) => !cancelled && ids.forEach((id) => setUserOnline(id, true)))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [connection, setUserOnline]);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([loadInbox(), loadGroups()]);
    setRefreshing(false);
  };

  const unreadTotal = conversations.filter((c) => c.unreadCount > 0).length;

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations
      .filter((c) => !q || c.patientName.toLowerCase().includes(q))
      .filter((c) => tab !== "unread" || c.unreadCount > 0)
      .sort((a, b) => {
        const ta = a.lastMessageAt ? parseServerTime(a.lastMessageAt).getTime() : 0;
        const tb = b.lastMessageAt ? parseServerTime(b.lastMessageAt).getTime() : 0;
        return tb - ta;
      });
  }, [conversations, search, tab]);

  /* ---------- actions ---------- */

  const openChat = (c: Conversation) =>
    navigation.navigate("TherapistChat", { chatSessionId: c.chatSessionId, partnerId: c.patientUserId, partnerName: c.patientName });

  const openDetails = (c: Conversation) =>
    navigation.navigate("PatientDetails", {
      patientId: c.patientId,
      patient: {
        patientId: c.patientId,
        patientUserId: c.patientUserId,
        patientName: c.patientName,
        avatarColor: c.avatarColor,
        patientAvatarUrl: c.patientAvatarUrl,
        chatSessionId: c.chatSessionId,
      },
    });

  const chatOptions = (c: Conversation) =>
    Alert.alert(c.patientName, undefined, [
      { text: "Patient details", onPress: () => openDetails(c) },
      {
        text: c.chatGroupId ? "Move to another group" : "Add to a group",
        onPress: async () => {
          if (groups.length === 0) await loadGroups();
          setAssignGroupId(c.chatGroupId ?? null);
          setAssignFor(c);
        },
      },
      ...(c.chatGroupId
        ? [{ text: "Remove from group", style: "destructive" as const, onPress: () => assignGroup(c, null) }]
        : []),
      { text: "Cancel", style: "cancel" as const },
    ]);

  const assignGroup = async (c: Conversation, groupId: number | null) => {
    try {
      await API.put(`/chat/sessions/${c.chatSessionId}/group`, { groupId });
      setAssignFor(null);
      await Promise.all([loadInbox(), loadGroups()]);
    } catch {
      Alert.alert("Couldn't move the chat", "Please try again.");
    }
  };

  const saveName = async () => {
    const name = nameValue.trim();
    if (!name || !nameDialog) return;
    setSavingName(true);
    try {
      if (nameDialog.mode === "create") await API.post("/chat/groups", { name });
      else await API.put(`/chat/groups/${nameDialog.group!.id}`, { name });
      setNameDialog(null);
      await loadGroups();
    } catch {
      Alert.alert("Couldn't save the group", "Please try again.");
    } finally {
      setSavingName(false);
    }
  };

  const groupOptions = (g: ChatGroupDto) =>
    Alert.alert(g.name, undefined, [
      {
        text: "Rename",
        onPress: () => {
          setNameValue(g.name);
          setNameDialog({ mode: "rename", group: g });
        },
      },
      {
        text: "Delete",
        style: "destructive",
        onPress: () =>
          Alert.alert("Delete group?", `"${g.name}" will be removed. The chats stay.`, [
            { text: "Cancel", style: "cancel" },
            {
              text: "Delete",
              style: "destructive",
              onPress: async () => {
                try {
                  await API.delete(`/chat/groups/${g.id}`);
                  if (groupFilter?.id === g.id) setGroupFilter(null);
                  await loadGroups();
                } catch {
                  Alert.alert("Couldn't delete the group", "Please try again.");
                }
              },
            },
          ]),
      },
      { text: "Cancel", style: "cancel" },
    ]);

  /* ---------- rendering ---------- */

  const renderConversation = ({ item }: { item: Conversation }) => {
    const online = presence[item.patientUserId] === true;
    const unread = item.unreadCount > 0;
    return (
      <Card style={styles.row} onPress={() => openChat(item)} onLongPress={() => chatOptions(item)}>
        <View style={[styles.avatar, item.avatarColor ? { backgroundColor: item.avatarColor } : null]}>
          <Text style={styles.avatarText}>{initialsOf(item.patientName)}</Text>
          {online && <View style={styles.onlineDot} />}
        </View>

        <View style={{ flex: 1 }}>
          <View style={styles.rowTop}>
            <Text style={[styles.name, unread && styles.nameUnread]} numberOfLines={1}>
              {item.patientName}
            </Text>
            <Text style={[styles.time, unread && styles.timeUnread]}>{whenLabel(item.lastMessageAt)}</Text>
          </View>
          <View style={styles.rowBottom}>
            <Text style={[styles.preview, unread && styles.previewUnread]} numberOfLines={1}>
              {item.lastMessage ?? "No messages yet"}
            </Text>
            {unread && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.unreadCount}</Text>
              </View>
            )}
          </View>
        </View>

        <TouchableOpacity onPress={() => openDetails(item)} hitSlop={8} style={styles.profileBtn} accessibilityLabel={`${item.patientName} details`}>
          <Ionicons name="person-circle-outline" size={s(24)} color={colors.brand} />
        </TouchableOpacity>
      </Card>
    );
  };

  const renderGroup = ({ item }: { item: ChatGroupDto }) => (
    <Card
      style={styles.row}
      onPress={() => {
        setGroupFilter(item);
        setTab("all");
      }}
      onLongPress={() => groupOptions(item)}
    >
      <View style={styles.groupIcon}>
        <Ionicons name="folder-outline" size={s(20)} color={colors.brand} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.preview}>
          {item.chatCount} {item.chatCount === 1 ? "chat" : "chats"}
        </Text>
      </View>
      {item.unreadCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{item.unreadCount}</Text>
        </View>
      )}
      <TouchableOpacity onPress={() => groupOptions(item)} hitSlop={8} accessibilityLabel="Group options">
        <Ionicons name="ellipsis-horizontal" size={s(18)} color={colors.subtle} />
      </TouchableOpacity>
    </Card>
  );

  let body: React.ReactNode;
  if (loading) body = <LoadingView message="Loading your patients…" />;
  else if (error && conversations.length === 0)
    body = (
      <EmptyState
        message="We couldn't load your patients."
        actionLabel="Retry"
        onAction={() => {
          setLoading(true);
          loadInbox();
        }}
      />
    );
  else if (tab === "groups")
    body = (
      <FlatList
        data={groups}
        keyExtractor={(g) => String(g.id)}
        renderItem={renderGroup}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        ListHeaderComponent={
          <TouchableOpacity
            style={styles.newGroup}
            onPress={() => {
              setNameValue("");
              setNameDialog({ mode: "create" });
            }}
          >
            <Ionicons name="add-circle-outline" size={s(20)} color={colors.brand} />
            <Text style={styles.newGroupText}>New group</Text>
          </TouchableOpacity>
        }
        ListEmptyComponent={
          <Text style={styles.empty}>
            Groups help you sort patients, for example by day or topic. Long-press a chat to add it to a group.
          </Text>
        }
      />
    );
  else
    body = (
      <FlatList
        data={shown}
        keyExtractor={(c) => String(c.chatSessionId)}
        renderItem={renderConversation}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {search.trim()
              ? `No patients match “${search.trim()}”.`
              : tab === "unread"
                ? "No unread messages."
                : groupFilter
                  ? "No chats in this group yet."
                  : "No patients yet. Tap the person icon at the top to add one by email."}
          </Text>
        }
        ListFooterComponent={shown.length > 0 ? <Text style={styles.hint}>Long-press a chat for more options.</Text> : null}
      />
    );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader
        title={navigation.canGoBack() ? "Patients" : "Messages"}
        leftAction={navigation.canGoBack() ? { type: "back", onPress: () => navigation.goBack() } : undefined}
        right={
          <TouchableOpacity onPress={() => setAddOpen(true)} hitSlop={10} accessibilityLabel="Add a patient">
            <Ionicons name="person-add-outline" size={s(21)} color={colors.brand} />
          </TouchableOpacity>
        }
      />

      <View style={styles.top}>
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={s(16)} color={colors.subtle} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search patients"
            placeholderTextColor={colors.subtle}
            style={styles.search}
          />
          {!!search && (
            <TouchableOpacity onPress={() => setSearch("")} hitSlop={10}>
              <Ionicons name="close-circle" size={s(16)} color={colors.subtle} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.tabs}>
          <Chip label="All" active={tab === "all"} onPress={() => setTab("all")} />
          <Chip label={unreadTotal ? `Unread (${unreadTotal})` : "Unread"} active={tab === "unread"} onPress={() => setTab("unread")} />
          <Chip label="Groups" active={tab === "groups"} onPress={() => setTab("groups")} />
        </View>

        {groupFilter && tab !== "groups" && (
          <TouchableOpacity style={styles.filter} onPress={() => setGroupFilter(null)}>
            <Ionicons name="folder-open-outline" size={s(14)} color={colors.brand} />
            <Text style={styles.filterText}>{groupFilter.name}</Text>
            <Ionicons name="close" size={s(14)} color={colors.brand} />
          </TouchableOpacity>
        )}
      </View>

      {body}

      {/* Add a patient by the email they signed up with */}
      <Modal visible={addOpen} transparent animationType="fade" onRequestClose={() => setAddOpen(false)}>
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Add a patient</Text>
            <Text style={styles.dialogText}>
              Enter the email the patient used to sign up in the app. They will appear in your list and you can message them and book sessions.
            </Text>
            <TextInput
              value={addEmail}
              onChangeText={setAddEmail}
              placeholder="patient@example.com"
              placeholderTextColor={colors.subtle}
              style={styles.dialogInput}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoFocus
              onSubmitEditing={addPatient}
            />
            <View style={styles.dialogActions}>
              <TouchableOpacity onPress={() => setAddOpen(false)} style={styles.dialogBtn}>
                <Text style={styles.dialogCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={addPatient}
                disabled={!addEmail.trim() || adding}
                style={[styles.dialogBtn, styles.dialogPrimary, (!addEmail.trim() || adding) && { opacity: 0.5 }]}
              >
                <Text style={styles.dialogPrimaryText}>{adding ? "Adding…" : "Add"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Create / rename group */}
      <Modal visible={!!nameDialog} transparent animationType="fade" onRequestClose={() => setNameDialog(null)}>
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>{nameDialog?.mode === "rename" ? "Rename group" : "New group"}</Text>
            <TextInput
              value={nameValue}
              onChangeText={setNameValue}
              placeholder="e.g. Monday group"
              placeholderTextColor={colors.subtle}
              style={styles.dialogInput}
              autoFocus
              maxLength={50}
              onSubmitEditing={saveName}
            />
            <View style={styles.dialogActions}>
              <TouchableOpacity onPress={() => setNameDialog(null)} style={styles.dialogBtn}>
                <Text style={styles.dialogCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={saveName}
                disabled={!nameValue.trim() || savingName}
                style={[styles.dialogBtn, styles.dialogPrimary, (!nameValue.trim() || savingName) && { opacity: 0.5 }]}
              >
                <Text style={styles.dialogPrimaryText}>{savingName ? "Saving…" : "Save"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add a chat to a group */}
      <Modal visible={!!assignFor} transparent animationType="fade" onRequestClose={() => setAssignFor(null)}>
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Add {assignFor?.patientName} to</Text>
            {groups.length === 0 ? (
              <Text style={styles.empty}>No groups yet. Create one in the Groups tab first.</Text>
            ) : (
              groups.map((g) => {
                const on = assignGroupId === g.id;
                return (
                  <TouchableOpacity key={g.id} style={styles.assignRow} onPress={() => setAssignGroupId(g.id)}>
                    <Ionicons name={on ? "radio-button-on" : "radio-button-off"} size={s(18)} color={on ? colors.brand : colors.subtle} />
                    <Text style={styles.assignText}>{g.name}</Text>
                  </TouchableOpacity>
                );
              })
            )}
            <View style={styles.dialogActions}>
              <TouchableOpacity onPress={() => setAssignFor(null)} style={styles.dialogBtn}>
                <Text style={styles.dialogCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => assignFor && assignGroup(assignFor, assignGroupId)}
                disabled={assignGroupId == null}
                style={[styles.dialogBtn, styles.dialogPrimary, assignGroupId == null && { opacity: 0.5 }]}
              >
                <Text style={styles.dialogPrimaryText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </AppSaveView>
  );
}

const AVATAR = s(46);

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  top: { paddingHorizontal: spacing.lg, paddingTop: vs(12) },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    height: s(42),
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  search: { flex: 1, fontSize: font.body, color: colors.ink, paddingVertical: 0 },
  tabs: { flexDirection: "row", gap: spacing.sm, marginTop: vs(12) },
  filter: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    marginTop: vs(10),
    paddingHorizontal: s(12),
    paddingVertical: vs(6),
    borderRadius: radius.pill,
    backgroundColor: colors.brandSoft,
  },
  filterText: { fontSize: font.small, fontWeight: weight.bold, color: colors.brand },

  list: { padding: spacing.lg, paddingBottom: vs(40), flexGrow: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: vs(8), padding: s(12) },
  avatar: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: font.body + 1, fontWeight: weight.heavy, color: colors.brand },
  onlineDot: {
    position: "absolute",
    right: -1,
    bottom: -1,
    width: s(13),
    height: s(13),
    borderRadius: s(7),
    backgroundColor: "#22c55e",
    borderWidth: 2,
    borderColor: colors.surface,
  },
  rowTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  rowBottom: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: 3 },
  name: { flex: 1, fontSize: font.body + 1, fontWeight: weight.bold, color: colors.ink },
  nameUnread: { fontWeight: weight.black },
  time: { fontSize: font.caption, color: colors.subtle },
  timeUnread: { color: colors.brandAccent, fontWeight: weight.bold },
  preview: { flex: 1, fontSize: font.small, color: colors.muted },
  previewUnread: { color: colors.ink, fontWeight: weight.semibold },
  badge: {
    minWidth: s(20),
    height: s(20),
    borderRadius: s(10),
    paddingHorizontal: 5,
    backgroundColor: colors.brandAccent,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: "#fff", fontSize: font.caption, fontWeight: weight.black },
  profileBtn: { paddingLeft: 2 },

  groupIcon: { width: AVATAR, height: AVATAR, borderRadius: radius.md, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  newGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: s(12),
    marginBottom: vs(10),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.brandAccent,
  },
  newGroupText: { fontSize: font.body, fontWeight: weight.bold, color: colors.brand },

  empty: { textAlign: "center", color: colors.muted, fontSize: font.body, lineHeight: s(20), marginTop: vs(24), paddingHorizontal: spacing.md },
  hint: { textAlign: "center", color: colors.subtle, fontSize: font.caption, marginTop: vs(6) },

  overlay: { flex: 1, backgroundColor: "rgba(17,24,39,0.45)", justifyContent: "center", padding: spacing.xl },
  dialog: { backgroundColor: colors.surface, borderRadius: radius.lg + 4, padding: spacing.lg },
  dialogTitle: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink, marginBottom: vs(12) },
  dialogText: { fontSize: font.small, lineHeight: s(19), color: colors.inkSoft, marginBottom: vs(12) },
  dialogInput: {
    height: s(44),
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSunken,
    paddingHorizontal: spacing.md,
    fontSize: font.body,
    color: colors.ink,
  },
  dialogActions: { flexDirection: "row", justifyContent: "flex-end", gap: spacing.sm, marginTop: vs(16) },
  dialogBtn: { paddingHorizontal: s(16), paddingVertical: vs(9), borderRadius: radius.pill },
  dialogPrimary: { backgroundColor: colors.brand },
  dialogCancel: { fontSize: font.body, fontWeight: weight.bold, color: colors.muted },
  dialogPrimaryText: { fontSize: font.body, fontWeight: weight.bold, color: "#fff" },
  assignRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: vs(10) },
  assignText: { fontSize: font.body, color: colors.ink },
});
