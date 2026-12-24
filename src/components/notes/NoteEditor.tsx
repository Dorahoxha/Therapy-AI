import React from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { s, vs } from "react-native-size-matters";
import { colors, font, radius, spacing, weight } from "styles/theme";

export const NOTE_PROMPTS = ["Presenting concerns", "Observations", "Interventions", "Progress", "Plan / next steps"];

/** Large text area for a clinical note, with optional headings that insert a short structure. */
export default function NoteEditor({
  value,
  onChange,
  editable = true,
}: {
  value: string;
  onChange: (text: string) => void;
  editable?: boolean;
}) {
  const insert = (heading: string) => onChange(`${value.trimEnd()}${value.trim() ? "\n\n" : ""}${heading}: `);

  return (
    <View>
      <View style={[styles.paper, !editable && styles.paperLocked]}>
        <TextInput
          value={value}
          onChangeText={onChange}
          editable={editable}
          multiline
          placeholder="Write the note for this session…"
          placeholderTextColor={colors.subtle}
          style={styles.input}
          textAlignVertical="top"
          maxLength={8000}
        />
      </View>
      {editable && (
        <>
          <Text style={styles.hintTitle}>Add a heading</Text>
          <View style={styles.chips}>
            {NOTE_PROMPTS.map((p) => (
              <Text key={p} style={styles.chip} onPress={() => insert(p)}>
                + {p}
              </Text>
            ))}
          </View>
          <Text style={styles.count}>{value.length} / 8000</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  paper: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    minHeight: vs(240),
  },
  paperLocked: { backgroundColor: colors.surfaceMuted },
  input: { flex: 1, minHeight: vs(210), fontSize: font.title - 1, lineHeight: s(23), color: colors.ink, padding: 0 },
  hintTitle: { marginTop: vs(14), marginBottom: vs(8), fontSize: font.small, fontWeight: weight.heavy, color: colors.muted },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: {
    fontSize: font.small,
    fontWeight: weight.bold,
    color: colors.brand,
    backgroundColor: colors.brandSoft,
    borderRadius: radius.pill,
    paddingHorizontal: s(10),
    paddingVertical: vs(6),
    overflow: "hidden",
  },
  count: { marginTop: vs(8), fontSize: font.caption, color: colors.subtle, textAlign: "right" },
});
