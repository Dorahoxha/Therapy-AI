import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors, font, radius, spacing, weight } from "styles/theme";
import { vs } from "react-native-size-matters";

type Props = {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

/** "Nothing here" / "failed to load" message with an optional button (Retry, Create ...). */
export default function EmptyState({ message, actionLabel, onAction }: Props) {
  return (
    <View style={styles.center}>
      <Text style={styles.message}>{message}</Text>
      {!!actionLabel && !!onAction && (
        <TouchableOpacity style={styles.button} onPress={onAction} activeOpacity={0.85}>
          <Text style={styles.buttonText}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: spacing.lg },
  message: { color: colors.inkSoft, textAlign: "center", fontSize: font.body },
  button: {
    marginTop: spacing.md,
    backgroundColor: colors.ink,
    paddingHorizontal: spacing.lg,
    paddingVertical: vs(10),
    borderRadius: radius.md,
  },
  buttonText: { color: colors.surface, fontWeight: weight.black },
});
