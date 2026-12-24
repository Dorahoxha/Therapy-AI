import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { s, vs } from "react-native-size-matters";
import { colors, font, radius, spacing, weight } from "styles/theme";

const pad = (n: number) => String(n).padStart(2, "0");
const hms = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};

/**
 * Live stopwatch of a running session: time since "Start session", against the planned length.
 * Turns amber once the planned length is passed.
 */
export default function SessionTimer({ startedAt, plannedMinutes }: { startedAt: Date; plannedMinutes: number }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const elapsed = Math.max(0, Math.floor((now - startedAt.getTime()) / 1000));
  const planned = plannedMinutes * 60;
  const over = elapsed > planned;
  const progress = Math.min(1, planned > 0 ? elapsed / planned : 0);
  const tint = over ? "#b45309" : colors.brand;

  return (
    <View style={[styles.box, over && styles.boxOver]}>
      <View style={styles.top}>
        <View style={[styles.live, { backgroundColor: tint }]} />
        <Text style={[styles.label, { color: tint }]}>{over ? "OVER TIME" : "SESSION RUNNING"}</Text>
      </View>
      <Text style={[styles.clock, { color: tint }]}>{hms(elapsed)}</Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: tint }]} />
      </View>
      <View style={styles.bottom}>
        <Ionicons name="hourglass-outline" size={s(13)} color={colors.muted} />
        <Text style={styles.caption}>
          {over ? `${Math.floor((elapsed - planned) / 60)} min over the planned ${plannedMinutes} min` : `${Math.ceil((planned - elapsed) / 60)} min left of ${plannedMinutes} min`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: vs(12), padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.brandSoft },
  boxOver: { backgroundColor: colors.warningSoft },
  top: { flexDirection: "row", alignItems: "center", gap: 6 },
  live: { width: s(8), height: s(8), borderRadius: s(4) },
  label: { fontSize: font.caption, fontWeight: weight.black, letterSpacing: 1 },
  clock: { marginTop: vs(4), fontSize: s(38), fontWeight: weight.black, fontVariant: ["tabular-nums"] },
  track: { marginTop: vs(8), height: vs(6), borderRadius: 99, backgroundColor: "rgba(255,255,255,0.8)", overflow: "hidden" },
  fill: { height: "100%", borderRadius: 99 },
  bottom: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: vs(8) },
  caption: { fontSize: font.small, color: colors.inkSoft },
});
