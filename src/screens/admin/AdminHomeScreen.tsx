import React, { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { s, vs } from "react-native-size-matters";
import API from "api/axios";
import { AdminOverview, getAdminOverview } from "api/admin";
import { BrandShapes } from "components/auth/BrandBackground";
import HomeSkeleton from "components/home/HomeSkeleton";
import { Card, FocusedStatusBar, SectionTitle } from "components/ui";
import { colors, font, gradients, radius, spacing, weight } from "styles/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

/** Admin dashboard: how the clinic is set up, and what needs the admin's attention. No clinical data. */
export default function AdminHomeScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [data, setData] = useState<AdminOverview | null>(null);
  const [firstName, setFirstName] = useState("");
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [overview, me] = await Promise.allSettled([getAdminOverview(), API.get("/Account/me")]);
    if (overview.status === "fulfilled") {
      setData(overview.value);
      setError(false);
    } else setError(true);
    if (me.status === "fulfilled") setFirstName(me.value.data?.firstName ?? "");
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

  // the Users tab, optionally opened on a filter
  const openUsers = (params?: { role?: "Patient" | "Psychologist"; unassigned?: boolean; inactive?: boolean }) =>
    navigation.navigate("AdminUsers", params);

  const todo: { icon: IconName; text: string; action: string; onPress: () => void; tone: string }[] = [];
  if (data?.pendingRequests)
    todo.push({
      icon: "hand-left-outline",
      text: `${data.pendingRequests} ${data.pendingRequests === 1 ? "patient is" : "patients are"} asking for a psychologist`,
      action: "Review",
      onPress: () => navigation.navigate("AdminRequests"),
      tone: colors.warning,
    });
  if (data?.patientsWithoutPsychologist)
    todo.push({
      icon: "person-add-outline",
      text: `${data.patientsWithoutPsychologist} ${data.patientsWithoutPsychologist === 1 ? "patient has" : "patients have"} no psychologist yet`,
      action: "Assign",
      onPress: () => openUsers({ role: "Patient", unassigned: true }),
      tone: colors.warning,
    });
  if (data?.exercisesWaiting)
    todo.push({
      icon: "leaf-outline",
      text: `${data.exercisesWaiting} ${data.exercisesWaiting === 1 ? "exercise is" : "exercises are"} waiting to be published`,
      action: "Review",
      onPress: () => navigation.navigate("MindfulnessManageExercises", { isAdmin: true, waitingOnly: true }),
      tone: colors.brand,
    });

  return (
    <View style={styles.screen}>
      <FocusedStatusBar style="light" />
      <LinearGradient colors={gradients.admin} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.header, { paddingTop: insets.top + vs(14) }]}>
        <BrandShapes />
        <Text style={styles.kicker}>ADMIN</Text>
        <Text style={styles.hello}>Hello{firstName ? `, ${firstName}` : ""}</Text>
        <Text style={styles.sub}>Accounts, psychologists and content</Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
      >
        {!data && !error ? (
          <HomeSkeleton />
        ) : (
          <>
            {error && <Text style={styles.error}>The overview could not be loaded. Pull down to try again.</Text>}

            {/* ---------- numbers ---------- */}
            <View style={styles.grid}>
              <Stat icon="people-outline" value={data?.patients} label="Patients" onPress={() => openUsers({ role: "Patient" })} />
              <Stat icon="medkit-outline" value={data?.psychologists} label="Psychologists" onPress={() => openUsers({ role: "Psychologist" })} />
              <Stat icon="calendar-outline" value={data?.sessionsThisWeek} label="Sessions this week" />
              <Stat
                icon="ban-outline"
                value={data?.deactivatedAccounts}
                label="Deactivated"
                onPress={() => openUsers({ inactive: true })}
              />
            </View>

            {/* ---------- needs attention ---------- */}
            <SectionTitle>Needs attention</SectionTitle>
            {todo.length === 0 ? (
              <Card style={styles.allGood}>
                <Ionicons name="checkmark-circle" size={s(22)} color={colors.success} />
                <Text style={styles.allGoodText}>Nothing waiting. Every patient has a psychologist and all exercises are reviewed.</Text>
              </Card>
            ) : (
              todo.map((x) => (
                <Card key={x.text} style={styles.todo} onPress={x.onPress}>
                  <View style={[styles.todoIcon, { backgroundColor: x.tone === colors.warning ? colors.warningSoft : colors.brandSoft }]}>
                    <Ionicons name={x.icon} size={s(20)} color={x.tone} />
                  </View>
                  <Text style={styles.todoText}>{x.text}</Text>
                  <Text style={[styles.todoAction, { color: x.tone }]}>{x.action}</Text>
                </Card>
              ))
            )}

            {/* ---------- actions ---------- */}
            <SectionTitle>Manage</SectionTitle>
            <Card style={styles.list}>
              <Row icon="person-add-outline" label="Add a psychologist" hint="Create the account and hand over a temporary password" onPress={() => navigation.navigate("AddPsychologist")} />
              <View style={styles.divider} />
              <Row icon="people-outline" label="Users" hint="Assign patients, deactivate accounts, reset passwords" onPress={() => openUsers()} />
              <View style={styles.divider} />
              <Row icon="leaf-outline" label="Mindfulness exercises" hint="Review and publish what psychologists create" onPress={() => navigation.navigate("MindfulnessManageExercises", { isAdmin: true })} />
              <View style={styles.divider} />
              <Row icon="hand-left-outline" label="Psychologist requests" hint="Patients asking for a psychologist" onPress={() => navigation.navigate("AdminRequests")} />
              <View style={styles.divider} />
              <Row icon="list-outline" label="Activity log" hint="Who changed what, and when" onPress={() => navigation.navigate("AdminActivity")} />
            </Card>

            <View style={styles.privacy}>
              <Ionicons name="lock-closed-outline" size={s(15)} color={colors.muted} />
              <Text style={styles.privacyText}>
                Admins manage accounts and content. Check-ins, notes, journals and plans stay between each patient and their psychologist.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Stat({ icon, value, label, onPress }: { icon: IconName; value?: number; label: string; onPress?: () => void }) {
  return (
    <TouchableOpacity style={styles.stat} onPress={onPress} disabled={!onPress} activeOpacity={0.85}>
      <Ionicons name={icon} size={s(18)} color={colors.brandAccent} />
      <Text style={styles.statValue}>{value ?? "–"}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function Row({ icon, label, hint, onPress }: { icon: IconName; label: string; hint: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={s(19)} color={colors.brand} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowHint}>{hint}</Text>
      </View>
      <Ionicons name="chevron-forward" size={s(16)} color={colors.subtle} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  header: { paddingHorizontal: s(20), paddingBottom: vs(18), borderBottomLeftRadius: s(28), borderBottomRightRadius: s(28), overflow: "hidden" },
  kicker: { fontSize: font.caption, fontWeight: weight.black, letterSpacing: 1.5, color: "rgba(255,255,255,0.8)" },
  hello: { marginTop: vs(4), fontSize: s(21), fontWeight: weight.heavy, color: "#fff" },
  sub: { marginTop: 1, fontSize: font.small, color: "rgba(255,255,255,0.9)" },

  content: { padding: spacing.lg, paddingBottom: vs(40) },
  error: { fontSize: font.small, color: colors.danger, marginBottom: vs(10) },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  stat: {
    width: "47.5%",
    padding: s(14),
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: { marginTop: vs(6), fontSize: s(24), fontWeight: weight.black, color: colors.ink },
  statLabel: { fontSize: font.caption, color: colors.muted },

  allGood: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  allGoodText: { flex: 1, fontSize: font.body, color: colors.inkSoft, lineHeight: s(20) },
  todo: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: vs(8), padding: s(12) },
  todoIcon: { width: s(40), height: s(40), borderRadius: s(14), alignItems: "center", justifyContent: "center" },
  todoText: { flex: 1, fontSize: font.body, color: colors.ink, fontWeight: weight.semibold },
  todoAction: { fontSize: font.small, fontWeight: weight.heavy },

  list: { paddingVertical: 0, paddingHorizontal: spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: vs(12) },
  rowIcon: { width: s(36), height: s(36), borderRadius: radius.md, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  rowLabel: { fontSize: font.body, fontWeight: weight.heavy, color: colors.ink },
  rowHint: { marginTop: 1, fontSize: font.small, color: colors.muted },
  divider: { height: 1, backgroundColor: colors.border },

  privacy: { flexDirection: "row", gap: spacing.sm, marginTop: vs(18) },
  privacyText: { flex: 1, fontSize: font.small, lineHeight: s(18), color: colors.muted },
});
