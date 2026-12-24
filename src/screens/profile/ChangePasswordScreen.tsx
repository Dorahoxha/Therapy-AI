import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { s, vs } from "react-native-size-matters";
import { Card, ScreenHeader } from "components/ui";
import { useKeyboardOverlap } from "hooks/useKeyboardOverlap";
import { accountError, changePassword, clearMustChangePassword } from "api/account";
import { logoutUser } from "api/auth";
import { colors, font, radius, spacing, weight } from "styles/theme";

const RULES = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "An uppercase and a lowercase letter", test: (p: string) => /[A-Z]/.test(p) && /[a-z]/.test(p) },
  { label: "A number", test: (p: string) => /\d/.test(p) },
  { label: "A symbol, like ! or -", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

/**
 * Change the password. `forced` = shown right after signing in with a temporary password:
 * nothing else in the app is reachable until a new password is chosen (or the user logs out).
 */
export default function ChangePasswordScreen({ navigation, forced = false }: { navigation?: any; forced?: boolean }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const { ref, overlap } = useKeyboardOverlap();

  const rulesOk = RULES.every((r) => r.test(next));
  const matches = next.length > 0 && next === confirm;
  const canSave = current.length > 0 && rulesOk && matches && next !== current && !saving;

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      await changePassword(current, next);
      if (forced) {
        // the router notices the flag is gone and opens the app
        await clearMustChangePassword();
      } else {
        Alert.alert("Password changed", "Use your new password next time you sign in.");
        navigation?.goBack();
      }
    } catch (e) {
      Alert.alert("Couldn't change the password", accountError(e));
    } finally {
      setSaving(false);
    }
  };

  const field = (label: string, value: string, set: (v: string) => void, placeholder: string) => (
    <>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrap}>
        <TextInput
          value={value}
          onChangeText={set}
          secureTextEntry={!show}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder={placeholder}
          placeholderTextColor={colors.subtle}
          style={styles.input}
        />
      </View>
    </>
  );

  return (
    <SafeAreaView style={styles.screen} edges={forced ? ["top", "bottom", "left", "right"] : ["top", "left", "right"]}>
      <ScreenHeader
        title={forced ? "Choose a new password" : "Change password"}
        leftAction={forced ? undefined : { type: "back", onPress: () => navigation?.goBack() }}
      />
      <View ref={ref} style={{ flex: 1, paddingBottom: overlap }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {forced && (
            <View style={styles.notice}>
              <Ionicons name="key-outline" size={s(18)} color={colors.brand} />
              <Text style={styles.noticeText}>
                You signed in with a temporary password. Choose your own password to continue. Only you will know it.
              </Text>
            </View>
          )}

          <Card>
            {field(forced ? "Temporary password" : "Current password", current, setCurrent, forced ? "The password you were given" : "Your current password")}
            <View style={styles.gap} />
            {field("New password", next, setNext, "Your new password")}
            <View style={styles.gap} />
            {field("Repeat the new password", confirm, setConfirm, "Type it again")}

            <TouchableOpacity style={styles.show} onPress={() => setShow((v) => !v)} hitSlop={8}>
              <Ionicons name={show ? "eye-off-outline" : "eye-outline"} size={s(16)} color={colors.brandAccent} />
              <Text style={styles.showText}>{show ? "Hide passwords" : "Show passwords"}</Text>
            </TouchableOpacity>
          </Card>

          <View style={styles.rules}>
            {RULES.map((r) => {
              const ok = r.test(next);
              return (
                <View key={r.label} style={styles.rule}>
                  <Ionicons name={ok ? "checkmark-circle" : "ellipse-outline"} size={s(16)} color={ok ? colors.success : colors.subtle} />
                  <Text style={[styles.ruleText, ok && styles.ruleOk]}>{r.label}</Text>
                </View>
              );
            })}
            <View style={styles.rule}>
              <Ionicons name={matches ? "checkmark-circle" : "ellipse-outline"} size={s(16)} color={matches ? colors.success : colors.subtle} />
              <Text style={[styles.ruleText, matches && styles.ruleOk]}>Both new passwords match</Text>
            </View>
          </View>

          <TouchableOpacity style={[styles.primary, !canSave && { opacity: 0.5 }]} onPress={save} disabled={!canSave}>
            <Ionicons name="lock-closed-outline" size={s(18)} color="#fff" />
            <Text style={styles.primaryText}>{saving ? "Saving…" : forced ? "Save and continue" : "Change password"}</Text>
          </TouchableOpacity>

          {forced && (
            <TouchableOpacity style={styles.logout} onPress={() => logoutUser()}>
              <Text style={styles.logoutText}>Log out</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },
  notice: { flexDirection: "row", gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.brandSoft, marginBottom: vs(14) },
  noticeText: { flex: 1, fontSize: font.small, lineHeight: s(19), color: colors.inkSoft },
  label: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginBottom: vs(6) },
  inputWrap: { backgroundColor: colors.surfaceSunken, borderRadius: radius.md },
  input: { paddingHorizontal: spacing.md, paddingVertical: vs(10), fontSize: font.body, color: colors.ink },
  gap: { height: vs(12) },
  show: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", marginTop: vs(12) },
  showText: { fontSize: font.small, fontWeight: weight.bold, color: colors.brandAccent },
  rules: { marginTop: vs(14), gap: vs(6) },
  rule: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  ruleText: { fontSize: font.small, color: colors.muted },
  ruleOk: { color: colors.success, fontWeight: weight.semibold },
  primary: {
    marginTop: vs(20),
    height: vs(50),
    borderRadius: radius.lg,
    backgroundColor: colors.brand,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  primaryText: { color: "#fff", fontSize: font.body, fontWeight: weight.bold },
  logout: { alignItems: "center", paddingVertical: vs(14) },
  logoutText: { fontSize: font.body, fontWeight: weight.bold, color: colors.muted },
});
