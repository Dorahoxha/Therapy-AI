import React, { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, LoadingView, ScreenHeader } from "components/ui";
import { useKeyboardOverlap } from "hooks/useKeyboardOverlap";
import { getMyPsychologistProfile, PsychologistPublic, updateMyPsychologistProfile } from "api/care";
import { accountError } from "api/account";
import { colors, font, radius, spacing, weight } from "styles/theme";

/** The psychologist's public profile: what patients see when they look for a psychologist. */
export default function PsychologistProfileScreen({ navigation }: any) {
  const [profile, setProfile] = useState<PsychologistPublic | null>(null);
  const [bio, setBio] = useState("");
  const [years, setYears] = useState("0");
  const [available, setAvailable] = useState(true);
  const [saving, setSaving] = useState(false);
  const { ref, overlap } = useKeyboardOverlap();

  useEffect(() => {
    getMyPsychologistProfile()
      .then((p) => {
        setProfile(p);
        setBio(p.bio ?? "");
        setYears(String(p.yearsOfExperience ?? 0));
        setAvailable(p.isAvailable);
      })
      .catch(() => Alert.alert("Couldn't load your profile", "Please try again."));
  }, []);

  const save = async () => {
    const y = parseInt(years || "0", 10);
    setSaving(true);
    try {
      await updateMyPsychologistProfile({ bio: bio.trim(), yearsOfExperience: isNaN(y) ? 0 : y, isAvailable: available });
      navigation.goBack();
    } catch (e) {
      Alert.alert("Couldn't save", accountError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader
        title="My public profile"
        leftAction={{ type: "back", onPress: () => navigation.goBack() }}
        right={
          profile ? (
            <TouchableOpacity onPress={save} disabled={saving} hitSlop={10}>
              <Text style={[styles.save, saving && { color: colors.subtle }]}>{saving ? "Saving…" : "Save"}</Text>
            </TouchableOpacity>
          ) : undefined
        }
      />
      {!profile ? (
        <LoadingView />
      ) : (
        <View ref={ref} style={{ flex: 1, paddingBottom: overlap }}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.lead}>Patients see this when they look for a psychologist, and in their profile once you are their psychologist.</Text>

            <Card style={styles.toggle}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleTitle}>Taking new patients</Text>
                <Text style={styles.toggleText}>{available ? "You appear in “Find a psychologist”." : "You are hidden from new patients. Your current patients are not affected."}</Text>
              </View>
              <Switch value={available} onValueChange={setAvailable} trackColor={{ true: colors.brandAccent, false: colors.borderStrong }} thumbColor="#fff" />
            </Card>

            <Card style={styles.mt}>
              <Text style={styles.label}>About you</Text>
              <TextInput
                value={bio}
                onChangeText={setBio}
                placeholder="Your approach, the topics you work with (e.g. anxiety, stress, sleep), languages you speak"
                placeholderTextColor={colors.subtle}
                style={[styles.input, styles.bio]}
                multiline
                maxLength={1500}
              />
              <Text style={styles.count}>{bio.length} / 1500</Text>
              <Text style={[styles.label, styles.mt]}>Years of experience</Text>
              <TextInput value={years} onChangeText={(v) => setYears(v.replace(/[^0-9]/g, ""))} keyboardType="number-pad" maxLength={2} style={[styles.input, styles.years]} />
            </Card>

            <View style={styles.preview}>
              <Ionicons name="eye-outline" size={s(15)} color={colors.muted} />
              <Text style={styles.previewText}>
                {profile.patientCount} {profile.patientCount === 1 ? "patient" : "patients"} in your care · shown to patients: name, years of experience and this text.
              </Text>
            </View>
          </ScrollView>
        </View>
      )}
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },
  save: { fontSize: font.body, fontWeight: weight.heavy, color: colors.brand },
  lead: { fontSize: font.body, lineHeight: s(20), color: colors.muted, marginBottom: vs(12) },
  toggle: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  toggleTitle: { fontSize: font.body, fontWeight: weight.heavy, color: colors.ink },
  toggleText: { marginTop: 2, fontSize: font.small, color: colors.muted, lineHeight: s(18) },
  mt: { marginTop: vs(12) },
  label: { fontSize: font.small, fontWeight: weight.heavy, color: colors.muted, marginBottom: vs(6) },
  input: { backgroundColor: colors.surfaceSunken, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: vs(10), fontSize: font.body, color: colors.ink },
  bio: { minHeight: vs(130), textAlignVertical: "top" },
  count: { marginTop: 4, fontSize: font.caption, color: colors.subtle, textAlign: "right" },
  years: { width: s(80), textAlign: "center" },
  preview: { flexDirection: "row", gap: spacing.sm, marginTop: vs(14) },
  previewText: { flex: 1, fontSize: font.small, lineHeight: s(18), color: colors.muted },
});
