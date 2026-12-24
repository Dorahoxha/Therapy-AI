import React, { useCallback, useState } from "react";
import { Alert, FlatList, Modal, RefreshControl, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Badge, Card, Chip, EmptyState, LoadingView, ScreenHeader } from "components/ui";
import { AdminRequest, approveRequest, declineRequest, getAdminRequests } from "api/care";
import { adminError, AdminUser, getAdminUsers } from "api/admin";
import { chatDayLabel, parseServerTime } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

type Tab = "Active" | "Approved" | "Rejected";

/** Patients asking for a psychologist: approve (assign) or decline with a short reason. */
export default function AdminRequestsScreen({ navigation }: any) {
  const [tab, setTab] = useState<Tab>("Active");
  const [items, setItems] = useState<AdminRequest[]>([]);
  const [psychologists, setPsychologists] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [approveFor, setApproveFor] = useState<AdminRequest | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [declineFor, setDeclineFor] = useState<AdminRequest | null>(null);
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    try {
      setError(false);
      const [list, psys] = await Promise.all([getAdminRequests(tab), getAdminUsers("Psychologist")]);
      setItems(list);
      setPsychologists(psys.filter((p) => p.isActive && p.ownPsychologistId));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const doApprove = async () => {
    if (!approveFor || pick == null) return;
    try {
      await approveRequest(approveFor.id, pick);
      setApproveFor(null);
      await load();
    } catch (e) {
      Alert.alert("Couldn't approve", adminError(e));
    }
  };

  const doDecline = async () => {
    if (!declineFor) return;
    try {
      await declineRequest(declineFor.id, reason.trim());
      setDeclineFor(null);
      setReason("");
      await load();
    } catch (e) {
      Alert.alert("Couldn't decline", adminError(e));
    }
  };

  const renderItem = ({ item }: { item: AdminRequest }) => (
    <Card style={styles.card}>
      <View style={styles.top}>
        <Text style={styles.patient}>{item.patientName || "Patient"}</Text>
        <Text style={styles.when}>{chatDayLabel(parseServerTime(item.created))}</Text>
      </View>
      <Text style={styles.asked}>
        Asked for: <Text style={styles.askedStrong}>{item.psychologistName ?? "any available psychologist"}</Text>
      </Text>
      {!!item.reason && <Text style={styles.reason}>“{item.reason}”</Text>}
      {item.status === "Active" ? (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.btn, styles.approve]}
            onPress={() => {
              setPick(item.psychologistId ?? psychologists[0]?.ownPsychologistId ?? null);
              setApproveFor(item);
            }}
          >
            <Ionicons name="checkmark" size={s(16)} color="#fff" />
            <Text style={styles.approveText}>Approve</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, styles.decline]}
            onPress={() => {
              setReason("");
              setDeclineFor(item);
            }}
          >
            <Text style={styles.declineText}>Decline</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={{ marginTop: vs(8), alignSelf: "flex-start" }}>
          <Badge text={item.status === "Approved" ? "Approved" : "Declined"} kind={item.status === "Approved" ? "good" : "bad"} />
        </View>
      )}
    </Card>
  );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader title="Requests" leftAction={{ type: "back", onPress: () => navigation.goBack() }} />
      <View style={styles.tabs}>
        {(["Active", "Approved", "Rejected"] as Tab[]).map((t) => (
          <Chip
            key={t}
            label={t === "Active" ? "Waiting" : t === "Rejected" ? "Declined" : "Approved"}
            active={tab === t}
            onPress={() => {
              setLoading(true);
              setTab(t);
            }}
          />
        ))}
      </View>

      {loading ? (
        <LoadingView />
      ) : error ? (
        <EmptyState message="We couldn't load the requests." actionLabel="Retry" onAction={load} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(r) => String(r.id)}
          renderItem={renderItem}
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
          ListEmptyComponent={<Text style={styles.empty}>{tab === "Active" ? "No patient is waiting for a psychologist." : "Nothing here yet."}</Text>}
        />
      )}

      {/* Approve: choose the psychologist (the requested one is preselected) */}
      <Modal visible={!!approveFor} transparent animationType="fade" onRequestClose={() => setApproveFor(null)}>
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Psychologist for {approveFor?.patientName}</Text>
            {psychologists.map((p) => {
              const on = pick === p.ownPsychologistId;
              return (
                <TouchableOpacity key={p.userId} style={styles.pickRow} onPress={() => setPick(p.ownPsychologistId)}>
                  <Ionicons name={on ? "radio-button-on" : "radio-button-off"} size={s(19)} color={on ? colors.brand : colors.subtle} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickName}>
                      {p.fullName}
                      {approveFor?.psychologistId === p.ownPsychologistId ? "  · requested" : ""}
                    </Text>
                    <Text style={styles.pickMeta}>{p.patientCount ?? 0} patients</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
            <View style={styles.dialogActions}>
              <TouchableOpacity onPress={() => setApproveFor(null)} style={styles.dialogBtn}>
                <Text style={styles.dialogCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={doApprove} disabled={pick == null} style={[styles.dialogBtn, styles.dialogPrimary, pick == null && { opacity: 0.5 }]}>
                <Text style={styles.dialogPrimaryText}>Approve</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Decline with an optional reason (sent to the patient) */}
      <Modal visible={!!declineFor} transparent animationType="fade" onRequestClose={() => setDeclineFor(null)}>
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Decline the request?</Text>
            <Text style={styles.dialogText}>{declineFor?.patientName} gets a notification with your message.</Text>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="e.g. Please call the clinic so we can find the right person"
              placeholderTextColor={colors.subtle}
              style={styles.input}
              multiline
              maxLength={300}
            />
            <View style={styles.dialogActions}>
              <TouchableOpacity onPress={() => setDeclineFor(null)} style={styles.dialogBtn}>
                <Text style={styles.dialogCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={doDecline} style={[styles.dialogBtn, styles.dialogDanger]}>
                <Text style={styles.dialogPrimaryText}>Decline</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  tabs: { flexDirection: "row", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: vs(12) },
  list: { padding: spacing.lg, paddingBottom: vs(40), flexGrow: 1 },
  card: { marginBottom: vs(10), padding: s(14) },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  patient: { fontSize: font.body + 1, fontWeight: weight.heavy, color: colors.ink },
  when: { fontSize: font.caption, color: colors.muted },
  asked: { marginTop: vs(6), fontSize: font.small, color: colors.muted },
  askedStrong: { fontWeight: weight.bold, color: colors.ink },
  reason: { marginTop: vs(6), fontSize: font.body, fontStyle: "italic", color: colors.inkSoft, lineHeight: s(20) },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: vs(12) },
  btn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingVertical: vs(9), borderRadius: radius.md },
  approve: { backgroundColor: colors.brand },
  approveText: { color: "#fff", fontWeight: weight.bold, fontSize: font.small },
  decline: { backgroundColor: colors.dangerSoft },
  declineText: { color: colors.dangerStrong, fontWeight: weight.bold, fontSize: font.small },
  empty: { textAlign: "center", color: colors.muted, fontSize: font.body, marginTop: vs(30) },
  overlay: { flex: 1, backgroundColor: "rgba(17,24,39,0.45)", justifyContent: "center", padding: spacing.xl },
  dialog: { backgroundColor: colors.surface, borderRadius: radius.lg + 4, padding: spacing.lg },
  dialogTitle: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink, marginBottom: vs(8) },
  dialogText: { fontSize: font.small, color: colors.inkSoft, marginBottom: vs(10) },
  pickRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: vs(10) },
  pickName: { fontSize: font.body, fontWeight: weight.bold, color: colors.ink },
  pickMeta: { fontSize: font.caption, color: colors.muted },
  input: { minHeight: vs(64), borderRadius: radius.md, backgroundColor: colors.surfaceSunken, padding: spacing.md, fontSize: font.body, color: colors.ink, textAlignVertical: "top" },
  dialogActions: { flexDirection: "row", justifyContent: "flex-end", gap: spacing.sm, marginTop: vs(14) },
  dialogBtn: { paddingHorizontal: s(16), paddingVertical: vs(9), borderRadius: radius.pill },
  dialogPrimary: { backgroundColor: colors.brand },
  dialogDanger: { backgroundColor: colors.dangerStrong },
  dialogCancel: { fontSize: font.body, fontWeight: weight.bold, color: colors.muted },
  dialogPrimaryText: { fontSize: font.body, fontWeight: weight.bold, color: "#fff" },
});
