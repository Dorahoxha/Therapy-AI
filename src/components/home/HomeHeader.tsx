import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { s, vs } from "react-native-size-matters";
import NotificationButton from "components/buttons/NotificationButton";
import { BRAND_GRADIENT, BrandShapes } from "components/auth/BrandBackground";
import CrisisPill from "components/home/CrisisPill";
import { FocusedStatusBar } from "components/ui";
import { colors, font, weight } from "styles/theme";

function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

/** Teal header of the patient home: crisis shortcut and bell on top, greeting below. */
export default function HomeHeader({ onCrisisPress }: { onCrisisPress: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient colors={BRAND_GRADIENT} style={[styles.header, { paddingTop: insets.top + vs(14) }]}>
      <FocusedStatusBar style="light" />
      <BrandShapes />

      <View style={styles.topRow}>
        <CrisisPill onPress={onCrisisPress} />
        <NotificationButton compact />
      </View>

      <Text style={styles.hello} numberOfLines={1} adjustsFontSizeToFit>
        {greeting()}
      </Text>
      <Text style={styles.sub} numberOfLines={1}>
        Let's take care of you today
      </Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: s(20),
    paddingBottom: vs(14),
    borderBottomLeftRadius: s(28),
    borderBottomRightRadius: s(28),
    overflow: "hidden",
  },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  hello: { marginTop: vs(8), fontSize: s(19), fontWeight: weight.heavy, color: colors.surface },
  sub: { marginTop: 1, fontSize: font.small, color: "rgba(255,255,255,0.88)" },
});
