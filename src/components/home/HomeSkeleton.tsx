import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { s, vs } from "react-native-size-matters";
import { colors, radius, spacing } from "styles/theme";

/** Soft pulsing placeholders in the shape of Home, shown until its first data arrives (no jumping cards). */
export default function HomeSkeleton() {
  const pulse = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.55, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View style={{ opacity: pulse }} accessibilityLabel="Loading">
      <View style={[styles.block, styles.hero]} />
      <View style={[styles.block, styles.row]} />
      <View style={[styles.block, styles.row]} />
      <View style={styles.line} />
      <View style={styles.tiles}>
        <View style={[styles.block, styles.tile]} />
        <View style={[styles.block, styles.tile]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  block: { backgroundColor: colors.surfaceSunken, borderRadius: radius.lg },
  hero: { height: vs(150), marginBottom: vs(14) },
  row: { height: vs(66), marginBottom: vs(14) },
  line: { width: s(110), height: vs(14), borderRadius: 6, backgroundColor: colors.surfaceSunken, marginTop: vs(6), marginBottom: vs(12) },
  tiles: { flexDirection: "row", gap: spacing.md },
  tile: { flex: 1, height: vs(132) },
});
