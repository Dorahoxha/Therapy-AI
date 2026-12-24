import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, FlatList, Modal, RefreshControl, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Badge, Card, Chip, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import {
  activateUser,
  adminError,
  AdminUser,
  assignPsychologist,
  deactivateUser,
  getAdminUsers,
  resetUserPassword,
} from "api/admin";
import { updateUser } from "api/care";
import { colors, font, radius, spacing, weight } from "styles/theme";

type Role = "Patient" | "Psychologist" | "Admin";
type Filter = "all" | "unassigned" | "inactive";

const initialsOf = (name: string) => {
  const p = name.trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] ?? "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
};

/**
 * Every account by role: assign or move patients to a psychologist, deactivate / reactivate an account,
 * reset a forgotten password. Opened from Home with a filter (e.g. patients without a psychologist).
 */
export default function AdminUsersScreen({ navigation, route }: any) {
  const [role, setRole] = useState<Role>(route?.params?.role ?? "Patient");
  const [filter, setFilter] = useState<Filter>(route?.params?.unassigned ? "unassigned" : route?.params?.inactive ? "inactive" : "all");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [psychologists, setPsychologists] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [assignFor, setAssignFor] = useState<AdminUser | null>(null);
  const [editFor, setEditFor] = useState<AdminUser | null>(null);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "" });
  const [savingEdit, setSavingEdit] = useState(false);

  const openEdit = (u: AdminUser) => {
    const [first, ...rest] = u.fullName.split(" ");
    setForm({ firstName: first ?? "", lastName: rest.join(" "), email: u.email ?? "" });
    setEditFor(u);
  };

  const saveEdit = async () => {
    if (!editFor) return;
    setSavingEdit(true);
    try {
      await updateUser(editFor.userId, { firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim() });
      setEditFor(null);
      await load();
    } catch (e) {
      Alert.alert("Couldn't save", adminError(e));
    } finally {
      setSavingEdit(false);
    }
  };

  // Home opens this tab with a filter; apply it when it changes
  useEffect(() => {
    if (route?.params?.role) setRole(route.params.role);
    setFilter(route?.params?.unassigned ? "unassigned" : route?.params?.inactive ? "inactive" : "all");
  }, [route?.params]);

  const load = useCallback(async () => {
    try {
      setError(false);
      const [list, psys] = await Promise.all([getAdminUsers(role), getAdminUsers("Psychologist")]);
      setUsers(list);
      setPsychologists(psys);
    } catch (e: any) {
      console.log("admin users error:", e?.response?.status);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [role]);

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

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .filter((u) => !q || u.fullName.toLowerCase().includes(q) || (u.email ?? "").toLowerCase().includes(q))
      .filter((u) => (filter === "unassigned" ? role === "Patient" && !u.psychologistId : filter === "inactive" ? !u.isActive : true));
  }, [users, search, filter, role]);

  /* ---------- actions ---------- */

  const resetPassword = (u: AdminUser) =>
    Alert.alert("Reset password?", `${u.fullName} gets a new temporary password. Their current password stops working and they are signed out.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: async () => {
          try {
            const r = await resetUserPassword(u.userId);
            Alert.alert(
              "Temporary password",
              `${r.email}\n\n${r.temporaryPassword}\n\nGive it to ${u.fullName.split(" ")[0] || "them"} in person or by phone. It is shown only once.`
            );
          } catch (e) {
            Alert.alert("Couldn't reset", adminError(e));
          }
        },
      },
    ]);

  const toggleActive = (u: AdminUser) =>
    u.isActive
      ? Alert.alert("Deactivate this account?", `${u.fullName} can no longer sign in. Their data is kept and the account can be reactivated.`, [
          { text: "Cancel", style: "cancel" },
          {
            text: "Deactivate",
            style: "destructive",
            onPress: async () => {
              try {
                await deactivateUser(u.userId);
                await load();
              } catch (e) {
                Alert.alert("Couldn't deactivate", adminError(e));
              }
            },
          },
        ])
      : activateUser(u.userId)
          .then(load)
          .catch((e) => Alert.alert("Couldn't reactivate", adminError(e)));

  const assign = async (psychologistId: number | null) => {
    if (!assignFor?.patientId) return;
    try {
      await assignPsychologist(assignFor.patientId, psychologistId);
      setAssignFor(null);
      await load();
    } catch (e) {
      Alert.alert("Couldn't save", adminError(e));
    }
  };

  const options = (u: AdminUser) => {
    const buttons: any[] = [];
    if (u.role === "Patient" && u.patientId)
      buttons.push({ text: u.psychologistId ? "Change psychologist" : "Assign a psychologist", onPress: () => setAssignFor(u) });
    buttons.push({ text: "Edit name or email", onPress: () => openEdit(u) });
    buttons.push({ text: "Reset password", onPress: () => resetPassword(u) });
    if (u.role !== "Admin") buttons.push({ text: u.isActive ? "Deactivate account" : "Reactivate account", style: u.isActive ? "destructive" : "default", onPress: () => toggleActive(u) });
    buttons.push({ text: "Cancel", style: "cancel" });
    Alert.alert(u.fullName, u.email ?? undefined, buttons);
  };

  /* ---------- rendering ---------- */

  const renderUser = ({ item: u }: { item: AdminUser }) => (
    <Card style={[styles.row, !u.isActive && styles.inactive]} onPress={() => options(u)}>
      <View style={[styles.avatar, u.role === "Psychologist" && styles.avatarPsy]}>
        <Text style={[styles.avatarText, u.role === "Psychologist" && styles.avatarTextPsy]}>{initialsOf(u.fullName)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.name} numberOfLines={1}>
          {u.fullName || "(no name)"}
        </Text>
        <Text style={styles.email} numberOfLines={1}>
          {u.email}
        </Text>
        {u.role === "Patient" && (
          <Text style={[styles.detail, !u.psychologistId && { color: colors.warning }]} numberOfLines={1}>
            {!u.patientId ? "Profile missing" : u.psychologistName ? `Psychologist: ${u.psychologistName}` : "No psychologist yet"}
          </Text>
        )}
        {u.role === "Psychologist" && (
          <Text style={styles.detail}>
            {u.patientCount ?? 0} {u.patientCount === 1 ? "patient" : "patients"}
          </Text>
        )}
      </View>
      {!u.isActive ? <Badge text="Deactivated" kind="bad" /> : <Ionicons name="ellipsis-horizontal" size={s(18)} color={colors.subtle} />}
    </Card>
  );

  let body: React.ReactNode;
  if (loading) body = <LoadingView message="Loading accounts…" />;
  else if (error && users.length === 0)
    body = (
      <EmptyState
        message="We couldn't load the accounts."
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
        data={shown}
        keyExtractor={(u) => String(u.userId)}
        renderItem={renderUser}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        ListHeaderComponent={<Text style={styles.summary}>{shown.length} of {users.length} · tap an account for actions</Text>}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {search.trim() ? `No account matches “${search.trim()}”.` : filter === "unassigned" ? "Every patient has a psychologist." : filter === "inactive" ? "No deactivated accounts." : "No accounts."}
          </Text>
        }
      />
    );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader
        title="Users"
        right={
          <TouchableOpacity onPress={() => navigation.navigate("AddPsychologist")} hitSlop={10} accessibilityLabel="Add a psychologist">
            <Ionicons name="person-add-outline" size={s(21)} color={colors.brand} />
          </TouchableOpacity>
        }
      />

      <View style={styles.top}>
        <View style={styles.segment}>
          {(["Patient", "Psychologist", "Admin"] as Role[]).map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.segmentBtn, role === r && styles.segmentOn]}
              onPress={() => {
                setLoading(true);
                setRole(r);
                if (r !== "Patient" && filter === "unassigned") setFilter("all");
              }}
            >
              <Text style={[styles.segmentText, role === r && styles.segmentTextOn]}>{r === "Patient" ? "Patients" : r === "Psychologist" ? "Psychologists" : "Admins"}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={s(16)} color={colors.subtle} />
          <TextInput value={search} onChangeText={setSearch} placeholder="Search by name or email" placeholderTextColor={colors.subtle} style={styles.search} autoCapitalize="none" />
        </View>

        <View style={styles.chips}>
          <Chip label="All" active={filter === "all"} onPress={() => setFilter("all")} />
          {role === "Patient" && <Chip label="No psychologist" active={filter === "unassigned"} onPress={() => setFilter("unassigned")} />}
          <Chip label="Deactivated" active={filter === "inactive"} onPress={() => setFilter("inactive")} />
        </View>
      </View>

      {body}

      {/* Edit name / email (people sign in with their email) */}
      <Modal visible={!!editFor} transparent animationType="fade" onRequestClose={() => setEditFor(null)}>
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Edit account</Text>
            <Text style={styles.dialogText}>Changing the email also changes what this person signs in with.</Text>
            {(["firstName", "lastName", "email"] as const).map((k) => (
              <TextInput
                key={k}
                value={form[k]}
                onChangeText={(v) => setForm((f) => ({ ...f, [k]: v }))}
                placeholder={k === "firstName" ? "First name" : k === "lastName" ? "Last name" : "Email"}
                placeholderTextColor={colors.subtle}
                style={styles.editInput}
                autoCapitalize={k === "email" ? "none" : "words"}
                keyboardType={k === "email" ? "email-address" : "default"}
              />
            ))}
            <View style={styles.dialogActions}>
              <TouchableOpacity onPress={() => setEditFor(null)} style={styles.dialogBtn}>
                <Text style={styles.dialogBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={saveEdit} disabled={savingEdit || !form.firstName.trim() || !form.email.trim()} style={styles.dialogBtn}>
                <Text style={[styles.dialogBtnText, { color: colors.brand }]}>{savingEdit ? "Saving…" : "Save"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Assign / change psychologist */}
      <Modal visible={!!assignFor} transparent animationType="fade" onRequestClose={() => setAssignFor(null)}>
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Psychologist for {assignFor?.fullName}</Text>
            <Text style={styles.dialogText}>The patient and the psychologist can chat right away. The patient's records stay with them.</Text>
            {psychologists.filter((p) => p.isActive && p.ownPsychologistId).length === 0 ? (
              <Text style={styles.empty}>No active psychologists. Add one first.</Text>
            ) : (
              psychologists
                .filter((p) => p.isActive && p.ownPsychologistId)
                .map((p) => {
                  const on = assignFor?.psychologistId === p.ownPsychologistId;
                  return (
                    <TouchableOpacity key={p.userId} style={styles.pick} onPress={() => assign(p.ownPsychologistId!)}>
                      <Ionicons name={on ? "radio-button-on" : "radio-button-off"} size={s(19)} color={on ? colors.brand : colors.subtle} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.pickName}>{p.fullName}</Text>
                        <Text style={styles.pickMeta}>
                          {p.patientCount ?? 0} {p.patientCount === 1 ? "patient" : "patients"}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
            )}
            <View style={styles.dialogActions}>
              {!!assignFor?.psychologistId && (
                <TouchableOpacity onPress={() => assign(null)} style={styles.dialogBtn}>
                  <Text style={[styles.dialogBtnText, { color: colors.dangerStrong }]}>Remove assignment</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => setAssignFor(null)} style={styles.dialogBtn}>
                <Text style={styles.dialogBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </AppSaveView>
  );
}

const AVATAR = s(42);

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  top: { paddingHorizontal: spacing.lg, paddingTop: vs(12) },
  segment: { flexDirection: "row", backgroundColor: colors.surfaceSunken, borderRadius: radius.pill, padding: 3 },
  segmentBtn: { flex: 1, alignItems: "center", paddingVertical: vs(8), borderRadius: radius.pill },
  segmentOn: { backgroundColor: colors.surface, elevation: 2, shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 4 },
  segmentText: { fontSize: font.small, fontWeight: weight.bold, color: colors.muted },
  segmentTextOn: { color: colors.brand },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: vs(10),
    paddingHorizontal: spacing.md,
    height: s(40),
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  search: { flex: 1, fontSize: font.body, color: colors.ink, paddingVertical: 0 },
  chips: { flexDirection: "row", gap: spacing.sm, marginTop: vs(10) },

  list: { padding: spacing.lg, paddingBottom: vs(40), flexGrow: 1 },
  summary: { fontSize: font.small, color: colors.muted, fontWeight: weight.semibold, marginBottom: vs(8) },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: vs(8), padding: s(12) },
  inactive: { opacity: 0.6 },
  avatar: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  avatarPsy: { backgroundColor: "#E3F1EA" },
  avatarText: { fontSize: font.body, fontWeight: weight.heavy, color: colors.brand },
  avatarTextPsy: { color: "#2F7A5E" },
  name: { fontSize: font.body + 1, fontWeight: weight.heavy, color: colors.ink },
  email: { marginTop: 1, fontSize: font.small, color: colors.muted },
  detail: { marginTop: 3, fontSize: font.caption, fontWeight: weight.bold, color: colors.brandAccent },
  empty: { textAlign: "center", color: colors.muted, fontSize: font.body, marginTop: vs(24) },

  overlay: { flex: 1, backgroundColor: "rgba(17,24,39,0.45)", justifyContent: "center", padding: spacing.xl },
  dialog: { backgroundColor: colors.surface, borderRadius: radius.lg + 4, padding: spacing.lg },
  dialogTitle: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  dialogText: { marginTop: 6, marginBottom: vs(8), fontSize: font.small, lineHeight: s(18), color: colors.inkSoft },
  pick: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: vs(10) },
  pickName: { fontSize: font.body, fontWeight: weight.bold, color: colors.ink },
  pickMeta: { fontSize: font.caption, color: colors.muted },
  editInput: {
    marginTop: vs(8),
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: vs(10),
    fontSize: font.body,
    color: colors.ink,
  },
  dialogActions: { flexDirection: "row", justifyContent: "flex-end", gap: spacing.sm, marginTop: vs(12) },
  dialogBtn: { paddingHorizontal: s(12), paddingVertical: vs(8) },
  dialogBtnText: { fontSize: font.body, fontWeight: weight.bold, color: colors.muted },
});
