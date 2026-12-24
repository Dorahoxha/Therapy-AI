import React from "react";
import { Alert, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, ScreenHeader, SectionTitle } from "components/ui";
import { EMERGENCY_NUMBER, HELPLINES } from "constants/crisis";
import { useOpenTherapistChat } from "hooks/useOpenTherapistChat";
import { colors, font, radius, spacing, weight } from "styles/theme";

const GROUNDING_STEPS = [
  "5 things you can see",
  "4 things you can touch",
  "3 things you can hear",
  "2 things you can smell",
  "1 thing you can taste",
];

function call(number: string) {
  Linking.openURL(`tel:${number.replace(/\s/g, "")}`).catch(() =>
    Alert.alert("Can't place the call", `Please dial ${number} from your phone.`)
  );
}

/** Where a patient goes when things feel too much: emergency number, helplines, their therapist, a calming exercise. */
export default function CrisisHelpScreen() {
  const navigation = useNavigation();
  const therapist = useOpenTherapistChat();

  return (
    <AppSaveView noPadding style={{ backgroundColor: colors.canvas }} safeAreaStyle={{ backgroundColor: colors.canvas }}>
      <ScreenHeader title="Crisis Help" leftAction={{ type: "back", onPress: () => navigation.goBack() }} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.lead}>You are not alone. Whatever you are feeling right now, help is available.</Text>

        {/* Emergency */}
        <View style={styles.emergency}>
          <Text style={styles.emergencyTitle}>In immediate danger?</Text>
          <Text style={styles.emergencyBody}>
            If you or someone else may be harmed, call emergency services now.
          </Text>
          <TouchableOpacity style={styles.emergencyBtn} activeOpacity={0.85} onPress={() => call(EMERGENCY_NUMBER)}>
            <Ionicons name="call" size={20} color={colors.surface} />
            <Text style={styles.emergencyBtnText}>Call {EMERGENCY_NUMBER}</Text>
          </TouchableOpacity>
        </View>

        {/* Helplines (hidden until some are configured) */}
        {HELPLINES.length > 0 && (
          <>
            <SectionTitle>Talk to someone now</SectionTitle>
            {HELPLINES.map((h) => (
              <Card key={h.number} onPress={() => call(h.number)} style={styles.row}>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>{h.name}</Text>
                  <Text style={styles.rowSub}>{[h.number, h.hours].filter(Boolean).join(" · ")}</Text>
                </View>
                <Ionicons name="call-outline" size={22} color={colors.brand} />
              </Card>
            ))}
          </>
        )}

        {/* Therapist */}
        <SectionTitle>Reach your care team</SectionTitle>
        <Card onPress={therapist.open} style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Message your psychologist</Text>
            <Text style={styles.rowSub}>They will see it when they are next online</Text>
          </View>
          <Ionicons name="chatbubbles-outline" size={22} color={colors.brand} />
        </Card>

        {/* Grounding */}
        <SectionTitle>Calm yourself right now</SectionTitle>
        <Card variant="filled">
          <Text style={styles.rowTitle}>5-4-3-2-1 grounding</Text>
          <Text style={styles.rowSub}>Breathe slowly. Look around you and name:</Text>
          {GROUNDING_STEPS.map((step, i) => (
            <View key={step} style={styles.step}>
              <View style={styles.stepNum}>
                <Text style={styles.stepNumText}>{5 - i}</Text>
              </View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </Card>

        <Text style={styles.disclaimer}>
          This app is not an emergency service and cannot respond to urgent situations.
        </Text>
      </ScrollView>
    </AppSaveView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: vs(32) },
  lead: { fontSize: font.title, color: colors.inkSoft, marginBottom: vs(16) },

  emergency: {
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: vs(8),
  },
  emergencyTitle: { fontSize: font.title, fontWeight: weight.heavy, color: colors.danger },
  emergencyBody: { marginTop: 4, fontSize: font.body, color: colors.inkSoft },
  emergencyBtn: {
    marginTop: vs(12),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.dangerStrong,
    borderRadius: radius.md,
    paddingVertical: vs(14),
  },
  emergencyBtnText: { color: colors.surface, fontSize: s(18), fontWeight: weight.heavy },

  row: { flexDirection: "row", alignItems: "center", marginBottom: vs(10) },
  rowText: { flex: 1, paddingRight: spacing.md },
  rowTitle: { fontSize: font.title, fontWeight: weight.bold, color: colors.ink },
  rowSub: { marginTop: 4, fontSize: font.body, color: colors.muted },

  step: { flexDirection: "row", alignItems: "center", marginTop: vs(10), gap: spacing.md },
  stepNum: {
    width: s(28),
    height: s(28),
    borderRadius: s(14),
    backgroundColor: colors.brandSoft,
    justifyContent: "center",
    alignItems: "center",
  },
  stepNumText: { fontWeight: weight.heavy, color: colors.brand },
  stepText: { fontSize: font.body, color: colors.ink },

  disclaimer: { marginTop: vs(20), fontSize: font.caption, color: colors.muted, textAlign: "center" },
});
