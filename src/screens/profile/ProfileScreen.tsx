import React, { useCallback, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { s, vs } from "react-native-size-matters";
import API from "api/axios";
import { logoutUser } from "api/auth";
import { usePresence } from "context/PresenceContext";
import { BRAND_GRADIENT, BrandShapes } from "components/auth/BrandBackground";
import FocusedStatusBar from "components/ui/FocusedStatusBar";
import { useOpenTherapistChat } from "hooks/useOpenTherapistChat";
import { colors, font, radius, spacing, weight } from "styles/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

type Profile = {
  name: string;
  email: string;
  role: string;
  memberSince: Date | null;
};

type Psychologist = { name: string } | null;

const initialsOf = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
};

/** The signed-in user's profile and settings. Shared by patients, psychologists and admins. */
export default function ProfileScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { connection } = usePresence();
  const therapist = useOpenTherapistChat({ fromOtherTab: true });

  const [profile, setProfile] = useState<Profile>({ name: "", email: "", role: "", memberSince: null });
  const [psychologist, setPsychologist] = useState<Psychologist>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const load = useCallback(async () => {
    // Fall back to what was stored at login, so the page is never empty
    const storedEmail =
      (await SecureStore.getItemAsync("currentUserEmailReal")) ?? (await SecureStore.getItemAsync("currentUserEmail")) ?? "";
    const storedRole = (await SecureStore.getItemAsync("userRole")) ?? "";

    let next: Profile = { name: storedEmail.split("@")[0], email: storedEmail, role: storedRole, memberSince: null };
    try {
      const res = await API.get("/Account/me");
      const me = res.data ?? {};
      const fullName = [me.firstName, me.lastName].filter(Boolean).join(" ").trim();
      next = {
        name: fullName || next.name,
        email: me.email || next.email,
        role: me.role || next.role,
        memberSince: me.memberSince ? new Date(me.memberSince) : null,
      };
    } catch {
      // older backend without /Account/me: keep the stored values
    }
    setProfile(next);

    if (next.role === "Patient") {
      try {
        const res = await API.get("/Chat/GetUserChatSessions");
        const session = Array.isArray(res.data) ? res.data[0] : null;
        setPsychologist(session?.partnerName ? { name: session.partnerName } : null);
      } catch {
        setPsychologist(null);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function doLogout() {
    setLoggingOut(true);
    // Tell the presence hub we are leaving (never block the logout on this)
    try {
      await connection?.invoke("NotifyOffline");
      await connection?.stop();
    } catch (err) {
      console.log("Presence cleanup failed:", err);
    }
    // Server logout + remove every stored token. The app router then shows the sign-in screen.
    await logoutUser();
  }

  const confirmLogout = () =>
    Alert.alert("Log out?", "You will need to sign in again to use the app.", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: doLogout },
    ]);

  const isPatient = profile.role === "Patient";
  const isPsychologist = profile.role === "Psychologist";
  // Profile is a tab; these screens live in the role's main stack
  const openInStack = (screen: string) =>
    isPatient
      ? navigation.navigate("HomeStack", { screen })
      : isPsychologist
        ? navigation.navigate("PsychHomeStack", { screen })
        : navigation.navigate(screen);
  const since = profile.memberSince?.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <View style={styles.screen}>
      <FocusedStatusBar style="light" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header in the brand teal, same as the sign-in screens */}
        <LinearGradient
          colors={BRAND_GRADIENT}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.header, { paddingTop: insets.top + vs(18) }]}
        >
          <BrandShapes />
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{profile.name ? initialsOf(profile.name) : ""}</Text>
          </View>
          <Text style={styles.name} numberOfLines={1}>
            {profile.name || " "}
          </Text>
          <Text style={styles.email} numberOfLines={1}>
            {profile.email}
          </Text>
          <View style={styles.badges}>
            {!!profile.role && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{profile.role}</Text>
              </View>
            )}
            {!!since && <Text style={styles.since}>Member since {since}</Text>}
          </View>
        </LinearGradient>

        <View style={styles.body}>
          {isPatient && (
            <>
              <Text style={styles.section}>Your care</Text>
              <View style={styles.card}>
                <View style={styles.psyRow}>
                  <View style={styles.psyIcon}>
                    <Ionicons name="person-outline" size={s(20)} color={colors.brand} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowLabel}>Your psychologist</Text>
                    <Text style={styles.psyName}>{psychologist?.name ?? "Not assigned yet"}</Text>
                  </View>
                  {!psychologist && (
                    <TouchableOpacity style={styles.message} onPress={() => openInStack("FindPsychologist")}>
                      <Ionicons name="search-outline" size={s(15)} color="#fff" />
                      <Text style={styles.messageText}>Find one</Text>
                    </TouchableOpacity>
                  )}
                  {psychologist && (
                    <TouchableOpacity style={styles.message} onPress={therapist.open} disabled={therapist.opening}>
                      <Ionicons name="chatbubble-outline" size={s(15)} color="#fff" />
                      <Text style={styles.messageText}>Message</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <Divider />
                <Row icon="calendar-outline" label="My sessions" onPress={() => navigation.navigate("HomeStack", { screen: "AppointmentList" })} />
                <Divider />
                <Row icon="book-outline" label="Journal" onPress={() => navigation.navigate("HomeStack", { screen: "Journal" })} />
                <Divider />
                <Row icon="analytics-outline" label="Mood history" onPress={() => navigation.navigate("HomeStack", { screen: "MoodHistory" })} />
                <Divider />
                <Row icon="trophy-outline" label="My progress" onPress={() => navigation.navigate("HomeStack", { screen: "MindfulnessProgress" })} />
              </View>
            </>
          )}

          {isPsychologist && (
            <>
              <Text style={styles.section}>Your work</Text>
              <View style={styles.card}>
                <Row icon="id-card-outline" label="My public profile" onPress={() => openInStack("PsychologistProfile")} />
              </View>
            </>
          )}

          <Text style={styles.section}>Settings</Text>
          <View style={styles.card}>
            <Row icon="language-outline" label="Language" value="English" />
            {isPatient && (
              <>
                <Divider />
                <Row icon="notifications-outline" label="Notifications" onPress={() => navigation.navigate("HomeStack", { screen: "Notifications" })} />
              </>
            )}
          </View>

          <Text style={styles.section}>Security</Text>
          <View style={styles.card}>
            <Row icon="key-outline" label="Change password" onPress={() => openInStack("ChangePassword")} />
            <Divider />
            <Row icon="shield-checkmark-outline" label="Two-factor authentication" value="Coming soon" disabled />
          </View>

          {isPatient && (
            <>
              <Text style={styles.section}>Support</Text>
              <View style={styles.card}>
                <Row
                  icon="medkit-outline"
                  label="Crisis help"
                  tint={colors.dangerStrong}
                  onPress={() => navigation.navigate("HomeStack", { screen: "CrisisHelp" })}
                />
              </View>
            </>
          )}

          <TouchableOpacity style={styles.logout} onPress={confirmLogout} disabled={loggingOut} activeOpacity={0.85}>
            <Ionicons name="log-out-outline" size={s(18)} color={colors.dangerStrong} />
            <Text style={styles.logoutText}>{loggingOut ? "Logging out…" : "Log out"}</Text>
          </TouchableOpacity>

          <Text style={styles.footer}>Terapi AI</Text>
        </View>
      </ScrollView>
    </View>
  );
}

/* -------------------- Rows -------------------- */

function Row({
  icon,
  label,
  value,
  tint,
  onPress,
  disabled,
}: {
  icon: IconName;
  label: string;
  value?: string;
  tint?: string;
  onPress?: () => void;
  /** shown greyed out: a feature that is planned but not available yet */
  disabled?: boolean;
}) {
  const content = (
    <>
      <Ionicons name={icon} size={s(20)} color={disabled ? colors.subtle : tint ?? colors.brand} />
      <Text style={[styles.rowText, tint && { color: tint }, disabled && styles.rowDisabled]}>{label}</Text>
      {!!value && <Text style={[styles.rowValue, disabled && styles.soon]}>{value}</Text>}
      {onPress && <Ionicons name="chevron-forward" size={s(16)} color={colors.subtle} />}
    </>
  );
  return onPress ? (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      {content}
    </TouchableOpacity>
  ) : (
    <View style={styles.row}>{content}</View>
  );
}

const Divider = () => <View style={styles.divider} />;

/* -------------------- Styles -------------------- */

const AVATAR = s(76);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingBottom: vs(30) },

  header: { alignItems: "center", paddingBottom: vs(40), paddingHorizontal: spacing.lg, overflow: "hidden" },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.5)",
  },
  avatarText: { fontSize: s(28), fontWeight: weight.black, color: colors.brand },
  name: { marginTop: vs(12), fontSize: s(21), fontWeight: weight.heavy, color: "#fff" },
  email: { marginTop: 2, fontSize: font.body, color: "rgba(255,255,255,0.9)" },
  badges: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: vs(10) },
  badge: { backgroundColor: "rgba(255,255,255,0.22)", borderRadius: radius.pill, paddingHorizontal: s(12), paddingVertical: vs(4) },
  badgeText: { color: "#fff", fontSize: font.caption, fontWeight: weight.heavy },
  since: { color: "rgba(255,255,255,0.85)", fontSize: font.caption },

  // the content overlaps the header with rounded corners, like Chat AI
  body: {
    marginTop: -vs(20),
    backgroundColor: colors.canvas,
    borderTopLeftRadius: radius.lg + 4,
    borderTopRightRadius: radius.lg + 4,
    paddingHorizontal: spacing.lg,
    paddingTop: vs(6),
  },
  section: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginTop: vs(16), marginBottom: vs(8) },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },

  psyRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: vs(12) },
  psyIcon: { width: s(40), height: s(40), borderRadius: s(20), backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  rowLabel: { fontSize: font.caption, color: colors.muted },
  psyName: { fontSize: font.body, fontWeight: weight.heavy, color: colors.ink, marginTop: 1 },
  message: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.brand,
    borderRadius: radius.pill,
    paddingHorizontal: s(12),
    paddingVertical: vs(7),
  },
  messageText: { color: "#fff", fontSize: font.small, fontWeight: weight.bold },

  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: vs(14) },
  rowText: { flex: 1, fontSize: font.body, fontWeight: weight.semibold, color: colors.ink },
  rowValue: { fontSize: font.body, color: colors.muted },
  rowDisabled: { color: colors.subtle },
  soon: {
    fontSize: font.caption,
    fontWeight: weight.bold,
    color: colors.subtle,
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.pill,
    paddingHorizontal: s(8),
    paddingVertical: 2,
    overflow: "hidden",
  },
  divider: { height: 1, backgroundColor: colors.border },

  logout: {
    marginTop: vs(22),
    height: vs(50),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  logoutText: { color: colors.dangerStrong, fontSize: font.body, fontWeight: weight.bold },
  footer: { marginTop: vs(16), textAlign: "center", fontSize: font.caption, color: colors.subtle },
});
