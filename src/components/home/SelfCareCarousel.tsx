import React, { useCallback, useRef } from "react";
import { FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { s, vs } from "react-native-size-matters";
import { colors, font, gradients, radius, spacing, weight } from "styles/theme";
import type { MindfulnessExerciseListDto } from "api/dto/mindfulness";
import { gradientFor } from "constants/mindfulness";

type Props = {
  exercises: MindfulnessExerciseListDto[];
  streakDays: number;
  onOpen: (exerciseId: number) => void;
  onViewAll: () => void;
};

const CARD_W = s(230);
const CARD_GAP = s(12);

/** "Self-care": a sideways row of exercise cards. A card peeks in from the right to show there is more. */
export default function SelfCareCarousel({ exercises, streakDays, onOpen, onViewAll }: Props) {
  const listRef = useRef<FlatList<MindfulnessExerciseListDto>>(null);

  // Back to the first card while the screen is out of sight, so returning from another page shows the default place.
  useFocusEffect(
    useCallback(() => {
      return () => listRef.current?.scrollToOffset({ offset: 0, animated: false });
    }, [])
  );

  if (exercises.length === 0) return null;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Self-care</Text>
          {streakDays > 0 ? (
            <Text style={styles.streak}>
              {streakDays}-day streak · keep it going
            </Text>
          ) : null}
        </View>
        <TouchableOpacity onPress={onViewAll} hitSlop={8}>
          <Text style={styles.viewAll}>VIEW ALL</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={listRef}
        data={exercises}
        keyExtractor={(e) => String(e.id)}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_W + CARD_GAP}
        decelerationRate="fast"
        // bleed to the screen edges while keeping the first card aligned with the rest of the page
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ width: CARD_GAP }} />}
        renderItem={({ item }) => <ExerciseCard item={item} onPress={() => onOpen(item.id)} />}
      />
    </View>
  );
}

function ExerciseCard({ item, onPress }: { item: MindfulnessExerciseListDto; onPress: () => void }) {
  const hasThumb = !!item.thumbnailUrl;
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={styles.cardWrap}>
      <LinearGradient colors={gradientFor(item.category)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        {hasThumb ? <Image source={{ uri: item.thumbnailUrl! }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
        {/* darkens the bottom so white text stays readable over any picture */}
        {hasThumb ? (
          <LinearGradient colors={["rgba(0,0,0,0.05)", "rgba(0,0,0,0.65)"]} style={StyleSheet.absoluteFill} />
        ) : (
          <View pointerEvents="none" style={styles.shape} />
        )}

        <View style={styles.chip}>
          <Ionicons name={item.mediaType?.toLowerCase() === "audio" ? "headset" : "play-circle"} size={12} color={colors.surface} />
          <Text style={styles.chipText}>{item.durationInMinutes} min</Text>
        </View>

        <View style={styles.bottom}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.cardMeta} numberOfLines={1}>
            {[item.category, item.level].filter(Boolean).join(" · ")}
          </Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: vs(20) },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: vs(10) },
  title: { fontSize: font.title - 1, fontWeight: weight.heavy, color: colors.ink },
  streak: { marginTop: 2, fontSize: font.caption, color: colors.muted },
  viewAll: { fontSize: font.caption, fontWeight: weight.heavy, color: colors.brandAccent, letterSpacing: 0.6 },

  list: { marginHorizontal: -spacing.lg },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: vs(6) },

  cardWrap: {
    width: CARD_W,
    borderRadius: radius.lg + 8,
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  card: { height: vs(138), borderRadius: radius.lg + 8, padding: s(14), overflow: "hidden", justifyContent: "space-between" },
  shape: {
    position: "absolute",
    width: s(120),
    height: s(120),
    borderRadius: s(60),
    right: -s(30),
    top: -s(30),
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.22)",
    borderRadius: 999,
    paddingHorizontal: s(8),
    paddingVertical: vs(3),
  },
  chipText: { color: colors.surface, fontSize: font.caption, fontWeight: weight.bold },
  bottom: {},
  cardTitle: { color: colors.surface, fontSize: font.title, fontWeight: weight.heavy },
  cardMeta: { marginTop: 2, color: "rgba(255,255,255,0.85)", fontSize: font.caption },
});
