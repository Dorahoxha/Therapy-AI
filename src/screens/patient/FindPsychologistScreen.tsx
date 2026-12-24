import React, { useCallback, useState } from "react";
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Badge, Card, LoadingView, ScreenHeader } from "components/ui";
import { useKeyboardOverlap } from "hooks/useKeyboardOverlap";
import {
  cancelMyRequest,
  getAvailablePsychologists,
  getMyPsychologist,
  getMyRequest,
  MyRequest,
  PsychologistPublic,
  requestPsychologist,
} from "api/care";
import { accountError } from "api/account";
import { chatDayLabel, parseServerTime } from "utils/dates";
import { colors, font, radius, spacing, weight } from "styles/theme";

const initialsOf = (name: string) => {
  const p = name.trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] ?? "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
};

/**
 * For a patient without a psychologist: see who is taking new patients and ask for one
 * (or "any psychologist"). The clinic's admin approves the request and the chat opens.
 */
export default function FindPsychologistScreen({ navigation }: any) {
  const [list, setList] = useState<PsychologistPublic[]>([]);
  const [mine, setMine] = useState<PsychologistPublic | null>(null);
  const [request, setRequest] = useState<MyRequest | null>(null);
  const [choice, setChoice] = useState<number | null | undefined>(undefined); // undefined = not chosen, null = any
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sending, setSending] = useState(false);
  const { ref, overlap } = useKeyboardOverlap();

  const load = useCallback(async () => {
    const [m, r, a] = await Promise.allSettled([getMyPsychologist(), getMyRequest(), getAvailablePsychologists()]);
    setMine(m.status === "fulfilled" ? m.value : null);
    setRequest(r.status === "fulfilled" ? r.value : null);
    setList(a.status === "fulfilled" ? a.value : []);
    setLoading(false);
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

  const send = async () => {
    if (choice === undefined) return;
    setSending(true);
    try {
      await requestPsychologist(choice, reason.trim());
      setReason("");
      setChoice(undefined);
      await load();
    } catch (e) {
      Alert.alert("Couldn't send the request", accountError(e));
    } finally {
      setSending(false);
    }
  };

  const cancel = () =>
    Alert.alert("Cancel your request?", undefined, [
      { text: "Keep it", style: "cancel" },
      {
        text: "Cancel request",
        style: "destructive",
        onPress: async () => {
          try {
            await cancelMyRequest();
            await load();
          } catch (e) {
            Alert.alert("Couldn't cancel", accountError(e));
          }
        },
      },
    ]);

  const waiting = request?.status === "Active";

  let body: React.ReactNode;
  if (loading) body = <LoadingView message="Loading…" />;
  else if (mine)
    body = (
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.current}>
          <Ionicons name="checkmark-circle" size={s(26)} color={colors.success} />
          <Text style={styles.currentTitle}>{mine.fullName} is your psychologist</Text>
          <Text style={styles.currentText}>You can message them from Home → Therapist.</Text>
        </Card>
      </ScrollView>
    );
  else
    body = (
      <View ref={ref} style={{ flex: 1, paddingBottom: overlap }}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}
        >
          {waiting ? (
            <Card style={styles.waiting}>
              <View style={styles.waitingTop}>
                <Ionicons name="time-outline" size={s(22)} color={colors.brand} />
                <Text style={styles.waitingTitle}>Your request is waiting</Text>
              </View>
              <Text style={styles.waitingText}>
                {request?.psychologistName ? `You asked for ${request.psychologistName}.` : "You asked for any available psychologist."} The clinic will
                reply soon; you'll get a notification. Sent {chatDayLabel(parseServerTime(request!.created)).toLowerCase()}.
              </Text>
              <TouchableOpacity onPress={cancel} style={styles.cancel}>
                <Text style={styles.cancelText}>Cancel request</Text>
              </TouchableOpacity>
            </Card>
          ) : (
            <>
              {request?.status === "Rejected" && (
                <View style={styles.rejected}>
                  <Ionicons name="information-circle-outline" size={s(16)} color={colors.warning} />
                  <Text style={styles.rejectedText}>Your last request was not approved. You can ask again, or contact the clinic.</Text>
                </View>
              )}
              <Text style={styles.lead}>Choose a psychologist, or let the clinic choose for you. The clinic confirms the request.</Text>

              <TouchableOpacity style={[styles.option, choice === null && styles.optionOn]} onPress={() => setChoice(null)} activeOpacity={0.85}>
                <View style={[styles.avatar, styles.anyAvatar]}>
                  <Ionicons name="people" size={s(18)} color={colors.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>Any available psychologist</Text>
                  <Text style={styles.meta}>The clinic matches you with someone</Text>
                </View>
                <Ionicons name={choice === null ? "radio-button-on" : "radio-button-off"} size={s(20)} color={choice === null ? colors.brand : colors.subtle} />
              </TouchableOpacity>

              {list.map((p) => {
                const on = choice === p.psychologistId;
                return (
                  <TouchableOpacity key={p.psychologistId} style={[styles.option, on && styles.optionOn]} onPress={() => setChoice(p.psychologistId)} activeOpacity={0.85}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{initialsOf(p.fullName)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.name}>{p.fullName}</Text>
                      <Text style={styles.meta}>{p.yearsOfExperience > 0 ? `${p.yearsOfExperience} years of experience` : "Psychologist"}</Text>
                      {!!p.bio && (
                        <Text style={styles.bio} numberOfLines={on ? undefined : 2}>
                          {p.bio}
                        </Text>
                      )}
                    </View>
                    <Ionicons name={on ? "radio-button-on" : "radio-button-off"} size={s(20)} color={on ? colors.brand : colors.subtle} />
                  </TouchableOpacity>
                );
              })}
              {list.length === 0 && <Text style={styles.none}>No psychologist is taking new patients right now. You can still ask; the clinic will help.</Text>}

              <Text style={styles.label}>What would you like help with? (optional)</Text>
              <TextInput
                value={reason}
                onChangeText={setReason}
                placeholder="A few words for the clinic, e.g. stress at work, sleep, anxiety"
                placeholderTextColor={colors.subtle}
                style={styles.input}
                multiline
                maxLength={1000}
              />
              <Text style={styles.privacy}>Only the clinic's staff read this message.</Text>

              <TouchableOpacity style={[styles.primary, (choice === undefined || sending) && { opacity: 0.5 }]} onPress={send} disabled={choice === undefined || sending}>
                <Ionicons name="paper-plane-outline" size={s(18)} color="#fff" />
                <Text style={styles.primaryText}>{sending ? "Sending…" : "Send request"}</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </View>
    );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader title="Find a psychologist" leftAction={{ type: "back", onPress: () => navigation.goBack() }} right={waiting ? <Badge text="Waiting" kind="info" /> : undefined} />
      {body}
    </AppSaveView>
  );
}

const AVATAR = s(44);

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },
  lead: { fontSize: font.body, lineHeight: s(20), color: colors.muted, marginBottom: vs(12) },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: s(12),
    marginBottom: vs(8),
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionOn: { borderColor: colors.brand, borderWidth: 2, backgroundColor: colors.brandSoft },
  avatar: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, backgroundColor: "#E3F1EA", alignItems: "center", justifyContent: "center" },
  anyAvatar: { backgroundColor: colors.brandSoft },
  avatarText: { fontSize: font.body, fontWeight: weight.heavy, color: "#2F7A5E" },
  name: { fontSize: font.body + 1, fontWeight: weight.heavy, color: colors.ink },
  meta: { marginTop: 1, fontSize: font.small, color: colors.muted },
  bio: { marginTop: vs(5), fontSize: font.small, lineHeight: s(18), color: colors.inkSoft },
  none: { fontSize: font.small, color: colors.muted, marginBottom: vs(8) },
  label: { marginTop: vs(14), marginBottom: vs(6), fontSize: font.small, fontWeight: weight.heavy, color: colors.muted },
  input: {
    minHeight: vs(80),
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    fontSize: font.body,
    color: colors.ink,
    textAlignVertical: "top",
  },
  privacy: { marginTop: vs(6), fontSize: font.caption, color: colors.subtle },
  primary: {
    marginTop: vs(18),
    height: vs(50),
    borderRadius: radius.lg,
    backgroundColor: colors.brand,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  primaryText: { color: "#fff", fontSize: font.body, fontWeight: weight.bold },
  waiting: { padding: s(16) },
  waitingTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  waitingTitle: { fontSize: font.title, fontWeight: weight.heavy, color: colors.brand },
  waitingText: { marginTop: vs(8), fontSize: font.body, lineHeight: s(20), color: colors.inkSoft },
  cancel: { marginTop: vs(12), alignSelf: "flex-start" },
  cancelText: { fontSize: font.small, fontWeight: weight.bold, color: colors.dangerStrong },
  rejected: { flexDirection: "row", gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.warningSoft, marginBottom: vs(12) },
  rejectedText: { flex: 1, fontSize: font.small, lineHeight: s(18), color: colors.warning },
  current: { alignItems: "center", paddingVertical: vs(24) },
  currentTitle: { marginTop: vs(10), fontSize: font.title, fontWeight: weight.heavy, color: colors.ink, textAlign: "center" },
  currentText: { marginTop: 4, fontSize: font.body, color: colors.muted, textAlign: "center" },
});
