import React, { useCallback, useRef, useState } from "react";
import { FlatList, NativeScrollEvent, NativeSyntheticEvent, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import { colors, font, radius, spacing, weight } from "styles/theme";

export type QuickTool = {
  key: string;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  /** one short line under the label */
  caption?: string;
  /** the tile's own two-colour gradient, so each tool is recognisable at a glance */
  colors: readonly [string, string];
  onPress: () => void;
};

const GAP = s(12);
const VISIBLE = 2; // tiles on screen at once

/**
 * Sideways row of big tiles: two are visible, the rest are reached by swiping or by the arrow button.
 * A forward arrow shows while there is more to the right and a back arrow once the row has been moved.
 * The row jumps back to the start when the screen is left, so it is always at its default place on return.
 */
export default function QuickTools({ tools }: { tools: QuickTool[] }) {
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<QuickTool>>(null);
  const [offset, setOffset] = useState(0);

  const rowWidth = width - spacing.lg * 2; // the page has spacing.lg padding on each side
  const tileW = (rowWidth - GAP * (VISIBLE - 1)) / VISIBLE;
  const step = tileW + GAP;
  const maxOffset = Math.max(0, tools.length * step - GAP - rowWidth);
  const hasMore = tools.length > VISIBLE && offset < maxOffset - 4;
  const hasBefore = offset > 4;

  // Reset while the screen is out of sight, so coming back from Calendar etc. shows no jump.
  useFocusEffect(
    useCallback(() => {
      return () => {
        listRef.current?.scrollToOffset({ offset: 0, animated: false });
        setOffset(0);
      };
    }, [])
  );

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => setOffset(e.nativeEvent.contentOffset.x);
  const showBefore = () => listRef.current?.scrollToOffset({ offset: Math.max(0, offset - step * VISIBLE), animated: true });
  const showMore = () => listRef.current?.scrollToOffset({ offset: Math.min(maxOffset, offset + step * VISIBLE), animated: true });

  return (
    <View>
      <FlatList
        ref={listRef}
        data={tools}
        horizontal
        keyExtractor={(t) => t.key}
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        onScroll={onScroll}
        scrollEventThrottle={16}
        ItemSeparatorComponent={() => <View style={{ width: GAP }} />}
        renderItem={({ item }) => (
          <TouchableOpacity style={{ width: tileW }} activeOpacity={0.88} onPress={item.onPress} accessibilityRole="button" accessibilityLabel={item.label}>
            <LinearGradient colors={item.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tile}>
              {/* soft decorative circles, like the hero card */}
              <View pointerEvents="none" style={styles.shapeBig} />
              <View pointerEvents="none" style={styles.shapeSmall} />

              <View style={styles.iconWrap}>
                <Ionicons name={item.icon} size={s(24)} color="#fff" />
              </View>
              <View>
                <Text style={styles.label} numberOfLines={1}>
                  {item.label}
                </Text>
                {!!item.caption && (
                  <Text style={styles.caption} numberOfLines={1}>
                    {item.caption}
                  </Text>
                )}
              </View>
            </LinearGradient>
          </TouchableOpacity>
        )}
      />

      {hasBefore && (
        <TouchableOpacity
          style={[styles.more, styles.back]}
          onPress={showBefore}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Show previous tools"
        >
          <Ionicons name="chevron-back" size={20} color={colors.brand} />
        </TouchableOpacity>
      )}

      {hasMore && (
        <TouchableOpacity
          style={styles.more}
          onPress={showMore}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Show more tools"
        >
          <Ionicons name="chevron-forward" size={20} color={colors.brand} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    minHeight: vs(132),
    justifyContent: "space-between",
    borderRadius: radius.lg + 4,
    padding: s(14),
    overflow: "hidden",
  },
  shapeBig: {
    position: "absolute",
    right: -s(30),
    top: -s(30),
    width: s(110),
    height: s(110),
    borderRadius: s(55),
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  shapeSmall: {
    position: "absolute",
    right: s(28),
    bottom: -s(26),
    width: s(60),
    height: s(60),
    borderRadius: s(30),
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  iconWrap: {
    width: s(46),
    height: s(46),
    borderRadius: s(16),
    backgroundColor: "rgba(255,255,255,0.22)",
    justifyContent: "center",
    alignItems: "center",
  },
  label: { fontSize: font.title, fontWeight: weight.heavy, color: "#fff" },
  caption: { marginTop: 2, fontSize: font.caption, color: "rgba(255,255,255,0.88)" },
  back: { right: undefined, left: -s(6) },
  more: {
    position: "absolute",
    right: -s(6),
    top: "50%",
    marginTop: -s(18),
    width: s(36),
    height: s(36),
    borderRadius: s(18),
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
});
