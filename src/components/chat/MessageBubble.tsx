import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { s, vs } from "react-native-size-matters";
import { Message } from "constants/types";
import { colors, font, radius, spacing } from "styles/theme";
import { clockTime, parseServerTime } from "utils/dates";

interface MessageBubbleProps {
  message: Message;
  currentUserId: number; // so we know which side to align
}

function formatTime(timestamp: string) {
  const date = parseServerTime(timestamp);
  return isNaN(date.getTime()) ? "" : clockTime(date);
}

export default function MessageBubble({ message, currentUserId }: MessageBubbleProps) {
  const isUser = message.senderId === currentUserId;

  return (
    <View style={[styles.row, isUser ? styles.rowUser : styles.rowPartner]}>
      <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubblePartner]}>
        <Text style={[styles.text, isUser ? styles.textUser : styles.textPartner]}>{message.text}</Text>
        <View style={styles.footer}>
          <Text style={[styles.time, isUser ? styles.timeUser : styles.timePartner]}>
            {formatTime(message.sentAt)}
          </Text>
          {isUser && (
            <Ionicons
              name={message.isRead ? "checkmark-done" : "checkmark"}
              size={s(14)}
              color={message.isRead ? "#9fd8ea" : "rgba(255,255,255,0.65)"}
            />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { marginBottom: vs(6), flexDirection: "row" },
  rowUser: { justifyContent: "flex-end" },
  rowPartner: { justifyContent: "flex-start" },
  bubble: {
    maxWidth: "80%",
    paddingHorizontal: spacing.md,
    paddingTop: vs(8),
    paddingBottom: vs(5),
    borderRadius: radius.lg,
  },
  bubbleUser: { backgroundColor: colors.brand, borderBottomRightRadius: s(4) },
  bubblePartner: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: s(4),
  },
  text: { fontSize: font.title - 1, lineHeight: s(21) },
  textUser: { color: "#fff" },
  textPartner: { color: colors.ink },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 4, marginTop: 2 },
  time: { fontSize: s(10.5) },
  timeUser: { color: "rgba(255,255,255,0.7)" },
  timePartner: { color: colors.subtle },
});
