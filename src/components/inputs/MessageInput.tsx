import React, { useState } from "react";
import { View, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { s, vs } from "react-native-size-matters";
import { colors, font, spacing } from "styles/theme";

interface MessageInputProps {
  onSend: (text: string) => void;
}

export default function MessageInput({ onSend }: MessageInputProps) {
  const [text, setText] = useState("");
  const canSend = text.trim().length > 0;

  const handleSend = () => {
    if (!canSend) return;
    onSend(text.trim());
    setText("");
  };

  return (
    <View style={styles.container}>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="Write a message…"
        placeholderTextColor={colors.subtle}
        style={styles.input}
        multiline
        maxLength={500}
      />

      <TouchableOpacity
        onPress={handleSend}
        style={[styles.button, !canSend && styles.buttonOff]}
        disabled={!canSend}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Send message"
      >
        <Ionicons name="send" size={s(18)} color="#fff" style={styles.icon} />
      </TouchableOpacity>
    </View>
  );
}

const BUTTON = s(42);

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: vs(8),
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    minHeight: BUTTON,
    maxHeight: vs(120),
    backgroundColor: colors.surfaceSunken,
    borderRadius: BUTTON / 2,
    paddingHorizontal: spacing.lg,
    paddingTop: vs(10),
    paddingBottom: vs(10),
    fontSize: font.title - 1,
    color: colors.ink,
  },
  button: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: BUTTON / 2,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonOff: { backgroundColor: colors.borderStrong },
  icon: { marginLeft: 2 },
});
