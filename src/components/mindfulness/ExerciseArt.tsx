import React from "react";
import { Image, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { categoryIcon, gradientFor } from "constants/mindfulness";

type Props = { category: string; thumbnailUrl?: string | null; iconSize: number; style?: StyleProp<ViewStyle> };

/** The exercise's picture, or its category's gradient with an icon when there is none. */
export default function ExerciseArt({ category, thumbnailUrl, iconSize, style }: Props) {
  return (
    <LinearGradient colors={gradientFor(category)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.art, style]}>
      {thumbnailUrl ? (
        <Image source={{ uri: thumbnailUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <>
          <View pointerEvents="none" style={styles.shape} />
          <Ionicons name={categoryIcon(category)} size={iconSize} color="rgba(255,255,255,0.95)" />
        </>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  art: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  shape: {
    position: "absolute",
    right: "-25%",
    top: "-35%",
    width: "80%",
    aspectRatio: 1,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
});
