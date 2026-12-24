import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, ScreenHeader } from "components/ui";
import { useKeyboardOverlap } from "hooks/useKeyboardOverlap";
import { adminError, createPsychologist, TemporaryPassword } from "api/admin";
import { colors, font, radius, spacing, weight } from "styles/theme";

/** Create a psychologist account. The app shows a temporary password once, to hand over to the psychologist. */
export default function AddPsychologistScreen({ navigation }: any) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<TemporaryPassword | null>(null);
  const { ref, overlap } = useKeyboardOverlap();

  const valid = firstName.trim() && lastName.trim() && /^\S+@\S+\.\S+$/.test(email.trim());

  const save = async () => {
    if (!valid || saving) return;
    setSaving(true);
    try {
      setCreated(await createPsychologist({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim() }));
    } catch (e) {
      Alert.alert("Couldn't create the account", adminError(e));
    } finally {
      setSaving(false);
    }
  };

  if (created)
    return (
      <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
        <ScreenHeader title="Psychologist added" leftAction={{ type: "close", onPress: () => navigation.goBack() }} />
        <View style={styles.content}>
          <View style={styles.doneIcon}>
            <Ionicons name="checkmark" size={s(30)} color="#fff" />
          </View>
          <Text style={styles.doneTitle}>
            {firstName.trim()} {lastName.trim()} can now sign in
          </Text>
          <Card style={styles.creds}>
            <Text style={styles.credLabel}>Email</Text>
            <Text style={styles.credValue} selectable>
              {created.email}
            </Text>
            <View style={styles.divider} />
            <Text style={styles.credLabel}>Temporary password</Text>
            <Text style={[styles.credValue, styles.password]} selectable>
              {created.temporaryPassword}
            </Text>
          </Card>
          <View style={styles.warn}>
            <Ionicons name="eye-off-outline" size={s(16)} color={colors.warning} />
            <Text style={styles.warnText}>
              This password is shown only once. Give it to the psychologist in person or by phone, not by email, and ask them to change it.
            </Text>
          </View>
          <TouchableOpacity style={styles.primary} onPress={() => navigation.goBack()}>
            <Text style={styles.primaryText}>Done</Text>
          </TouchableOpacity>
        </View>
      </AppSaveView>
    );

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader
        title="Add a psychologist"
        leftAction={{ type: "close", onPress: () => navigation.goBack() }}
        right={
          <TouchableOpacity onPress={save} disabled={!valid || saving} hitSlop={10}>
            <Text style={[styles.save, (!valid || saving) && styles.saveOff]}>{saving ? "Creating…" : "Create"}</Text>
          </TouchableOpacity>
        }
      />
      <View ref={ref} style={{ flex: 1, paddingBottom: overlap }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.lead}>
            Psychologists cannot sign up in the app themselves. Create their account here; they sign in with their email and a temporary password.
          </Text>
          <Card>
            <Text style={styles.label}>First name</Text>
            <TextInput value={firstName} onChangeText={setFirstName} style={styles.input} placeholder="e.g. Arta" placeholderTextColor={colors.subtle} />
            <Text style={[styles.label, styles.mt]}>Last name</Text>
            <TextInput value={lastName} onChangeText={setLastName} style={styles.input} placeholder="e.g. Krasniqi" placeholderTextColor={colors.subtle} />
            <Text style={[styles.label, styles.mt]}>Work email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              style={styles.input}
              placeholder="name@clinic.com"
              placeholderTextColor={colors.subtle}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              onSubmitEditing={save}
            />
          </Card>
          <TouchableOpacity style={[styles.primary, (!valid || saving) && { opacity: 0.5 }]} onPress={save} disabled={!valid || saving}>
            <Ionicons name="person-add-outline" size={s(18)} color="#fff" />
            <Text style={styles.primaryText}>{saving ? "Creating…" : "Create account"}</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },
  save: { fontSize: font.body, fontWeight: weight.heavy, color: colors.brand },
  saveOff: { color: colors.subtle },
  lead: { fontSize: font.body, lineHeight: s(20), color: colors.muted, marginBottom: vs(14) },
  label: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginBottom: vs(6) },
  mt: { marginTop: vs(12) },
  input: {
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: vs(10),
    fontSize: font.body,
    color: colors.ink,
  },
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

  doneIcon: {
    alignSelf: "center",
    width: s(60),
    height: s(60),
    borderRadius: s(30),
    backgroundColor: colors.success,
    alignItems: "center",
    justifyContent: "center",
    marginTop: vs(10),
  },
  doneTitle: { marginTop: vs(12), fontSize: font.title, fontWeight: weight.heavy, color: colors.ink, textAlign: "center" },
  creds: { marginTop: vs(18) },
  credLabel: { fontSize: font.caption, fontWeight: weight.heavy, color: colors.muted },
  credValue: { marginTop: 3, fontSize: font.title, fontWeight: weight.bold, color: colors.ink },
  password: { fontSize: s(22), letterSpacing: 1, color: colors.brand },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: vs(10) },
  warn: { flexDirection: "row", gap: spacing.sm, marginTop: vs(14), padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.warningSoft },
  warnText: { flex: 1, fontSize: font.small, lineHeight: s(18), color: colors.warning },
});
