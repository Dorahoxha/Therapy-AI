import React from "react";
import { Image, StyleSheet, TouchableOpacity } from "react-native";
import { s, vs } from "react-native-size-matters";
import BrandBackground from "components/auth/BrandBackground";
import { IMAGES } from "constants/images-paths";
import { colors } from "styles/theme";

type SplashScreenProps = {
  endSplash: () => void;
};

/** Shown while the app starts. Same background as the sign-in screens so the two feel like one flow. */
export default function SplashScreen({ endSplash }: SplashScreenProps) {
  return (
    <BrandBackground>
      <TouchableOpacity activeOpacity={0.9} onPress={endSplash} style={styles.center}>
        <TouchableOpacity activeOpacity={1} onPress={endSplash} style={styles.tile}>
          <Image source={IMAGES.logo} style={styles.logo} resizeMode="contain" />
        </TouchableOpacity>
      </TouchableOpacity>
    </BrandBackground>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  tile: {
    width: s(110),
    height: vs(80),
    borderRadius: s(22),
    backgroundColor: colors.surface,
    padding: s(10),
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  logo: { width: "100%", height: "100%" },
});
