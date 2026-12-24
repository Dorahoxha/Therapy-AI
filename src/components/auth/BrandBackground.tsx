import React, { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { s, vs } from "react-native-size-matters";

// A step lighter than the logo teals so the screen feels airy; still dark enough for white text.
export const BRAND_GRADIENT = ["#2F6F83", "#7DBCD3"] as const;

/** Brand gradient with soft decorative shapes and a light status bar. Used behind the splash and the auth screens. */
export default function BrandBackground({ children }: { children: ReactNode }) {
  return (
    <LinearGradient colors={BRAND_GRADIENT} style={styles.fill}>
      {/* white clock/battery icons: the background is dark at the top */}
      <StatusBar style="light" />
      <BrandShapes />
      {children}
    </LinearGradient>
  );
}

/** The soft translucent shapes. Fills its parent; clipped if the parent has overflow hidden. */
export function BrandShapes() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.shape, styles.blobTopLeft]} />
      <View style={[styles.shape, styles.circleTopRight]} />
      <View style={[styles.shape, styles.circleMidLeft]} />
      <View style={[styles.shape, styles.circleBottomLeft]} />
      <View style={[styles.shape, styles.blobBottomRight]} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  shape: { position: "absolute", backgroundColor: "rgba(255,255,255,0.10)" },
  blobTopLeft: {
    width: s(260),
    height: vs(130),
    borderRadius: s(70),
    top: -vs(40),
    left: -s(80),
    transform: [{ rotate: "-18deg" }],
  },
  circleTopRight: {
    width: s(110),
    height: s(110),
    borderRadius: s(55),
    top: vs(70),
    right: -s(30),
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  circleMidLeft: {
    width: s(56),
    height: s(56),
    borderRadius: s(28),
    top: vs(250),
    left: s(18),
    backgroundColor: "rgba(255,255,255,0.07)",
  },
  circleBottomLeft: {
    width: s(200),
    height: s(200),
    borderRadius: s(100),
    bottom: -vs(60),
    left: -s(60),
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  blobBottomRight: {
    width: s(240),
    height: vs(120),
    borderRadius: s(70),
    bottom: -vs(30),
    right: -s(90),
    transform: [{ rotate: "-28deg" }],
    backgroundColor: "rgba(255,255,255,0.12)",
  },
});
