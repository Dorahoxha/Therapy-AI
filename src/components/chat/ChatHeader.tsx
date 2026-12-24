import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { s, vs } from "react-native-size-matters";
import { colors, font, spacing, weight } from "styles/theme";

interface ChatHeaderProps {
  partnerName?: string;
  partnerOnline?: boolean;
}

function initialsOf(name?: string) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** Back arrow, the partner's avatar and name, and whether they are online. */
export default function ChatHeader({ partnerName, partnerOnline }: ChatHeaderProps) {
  const navigation = useNavigation();

  return (
    <View style={styles.header}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={styles.back}
      >
        <Ionicons name="chevron-back" size={s(24)} color={colors.ink} />
      </TouchableOpacity>

      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{initialsOf(partnerName)}</Text>
        <View style={[styles.dot, { backgroundColor: partnerOnline ? "#22c55e" : colors.subtle }]} />
      </View>

      <View style={styles.texts}>
        <Text style={styles.title} numberOfLines={1}>
          {partnerName ?? "Chat"}
        </Text>
        <Text style={[styles.subtitle, partnerOnline && styles.subtitleOnline]}>
          {partnerOnline ? "Online" : "Offline"}
        </Text>
      </View>
    </View>
  );
}

const AVATAR = s(40);

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: vs(8),
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  back: { paddingRight: spacing.sm },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: colors.brand, fontWeight: weight.heavy, fontSize: font.body },
  dot: {
    position: "absolute",
    right: -1,
    bottom: -1,
    width: s(12),
    height: s(12),
    borderRadius: s(6),
    borderWidth: 2,
    borderColor: colors.surface,
  },
  texts: { flex: 1, marginLeft: spacing.md },
  title: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  subtitle: { fontSize: font.caption, color: colors.muted, marginTop: 1 },
  subtitleOnline: { color: colors.success },
});
