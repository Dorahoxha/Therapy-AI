import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors, font, radius, spacing, weight } from "styles/theme";
import type { HomeUpdate } from "hooks/useHomeUpdates";

type Props = {
  visible: boolean;
  items: HomeUpdate[];
  onClose: () => void;
  onMarkRead: () => void;
  onOpenItem: (item: HomeUpdate) => void;
  onViewAll: () => void;
};

/** Popup shown on Home with the important updates of the day. */
export default function HomeUpdatesModal({ visible, items, onClose, onMarkRead, onOpenItem, onViewAll }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Important updates</Text>

          {items.map((n) => (
            <TouchableOpacity key={n.id} style={styles.item} activeOpacity={0.85} onPress={() => onOpenItem(n)}>
              <Text style={styles.itemTitle}>{n.title}</Text>
              <Text style={styles.itemBody}>{n.body}</Text>
            </TouchableOpacity>
          ))}

          <View style={styles.actions}>
            <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={onClose}>
              <Text style={styles.btnGhostText}>Close</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={onViewAll}>
              <Text style={styles.btnGhostText}>View</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={onMarkRead}>
              <Text style={styles.btnPrimaryText}>Mark read</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "center", padding: spacing.lg },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg },
  title: { fontSize: font.title, fontWeight: weight.heavy, marginBottom: 10, color: colors.ink },
  item: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border },
  itemTitle: { fontSize: font.body, fontWeight: weight.bold, color: colors.ink },
  itemBody: { marginTop: 4, fontSize: font.small, color: colors.inkSoft },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 12 },
  btn: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.md },
  btnGhost: { backgroundColor: colors.surfaceSunken },
  btnGhostText: { color: colors.ink, fontWeight: weight.bold },
  btnPrimary: { backgroundColor: colors.primary },
  btnPrimaryText: { color: colors.surface, fontWeight: weight.heavy },
});
