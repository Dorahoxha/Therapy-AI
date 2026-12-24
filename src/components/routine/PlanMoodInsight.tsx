import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { s, vs } from "react-native-size-matters";
import { Card } from "components/ui";
import type { DayPlanSummaryDto } from "api/dayPlan";
import { colors, font, radius, spacing, weight } from "styles/theme";

type Props = { summary: DayPlanSummaryDto; who?: "you" | "patient" };

/** "On days you planned, your check-in averaged 78 (vs 64 on other days)" plus planning stats for the period. */
export default function PlanMoodInsight({ summary, who = "you" }: Props) {
  const p = summary.averageMoodOnPlannedDays;
  const o = summary.averageMoodOnOtherDays;
  const canCompare = p != null && o != null;
  const subject = who === "you" ? "you" : "the patient";
  const your = who === "you" ? "your" : "their";

  let headline: string;
  if (canCompare) {
    const diff = Math.round((p! - o!) * 10) / 10;
    headline =
      diff > 0
        ? `On days ${subject} planned, ${your} check-in averaged ${p} — ${diff} higher than other days (${o}).`
        : diff < 0
          ? `On days ${subject} planned, ${your} check-in averaged ${p}, compared with ${o} on other days.`
          : `Check-ins averaged ${p} on planned and unplanned days alike.`;
  } else if (summary.plannedDays === 0) {
    headline = who === "you" ? "Plan a few days and check in on them to see how planning relates to your mood." : "No daily plans in this period yet.";
  } else {
    headline = "Keep checking in on planned and unplanned days. The comparison appears once there is data for both.";
  }

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <Ionicons name="git-compare-outline" size={s(18)} color={colors.brand} />
        <Text style={styles.title}>Planning and mood</Text>
        <Text style={styles.period}>last {summary.days} days</Text>
      </View>

      <Text style={styles.headline}>{headline}</Text>

      {canCompare && (
        <View style={styles.bars}>
          <Bar label="Planned days" value={p!} count={summary.moodDaysPlanned} strong />
          <Bar label="Other days" value={o!} count={summary.moodDaysOther} />
        </View>
      )}

      <View style={styles.stats}>
        <Stat value={`${summary.plannedDays}`} label="days planned" />
        <View style={styles.divider} />
        <Stat value={summary.averageCompletionPercent != null ? `${summary.averageCompletionPercent}%` : "–"} label="steps done" />
        <View style={styles.divider} />
        <Stat value={summary.averageEveningRating != null ? `${summary.averageEveningRating}/5` : "–"} label="evening rating" />
      </View>
    </Card>
  );
}

function Bar({ label, value, count, strong }: { label: string; value: number; count: number; strong?: boolean }) {
  return (
    <View style={styles.barRow}>
      <Text style={styles.barLabel}>{label}</Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.max(4, Math.min(100, value))}%` }, !strong && styles.fillMuted]} />
      </View>
      <Text style={styles.barValue}>
        {value}
        <Text style={styles.barCount}> ({count})</Text>
      </Text>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: vs(16) },
  head: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { flex: 1, fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  period: { fontSize: font.caption, color: colors.muted, fontWeight: weight.semibold },
  headline: { marginTop: vs(8), fontSize: font.body, lineHeight: s(20), color: colors.inkSoft },

  bars: { marginTop: vs(12), gap: vs(8) },
  barRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  barLabel: { width: s(86), fontSize: font.small, color: colors.inkSoft },
  track: { flex: 1, height: vs(8), borderRadius: radius.pill, backgroundColor: colors.surfaceSunken, overflow: "hidden" },
  fill: { height: "100%", borderRadius: radius.pill, backgroundColor: colors.brand },
  fillMuted: { backgroundColor: colors.borderStrong },
  barValue: { width: s(58), textAlign: "right", fontSize: font.small, fontWeight: weight.heavy, color: colors.ink },
  barCount: { fontWeight: weight.semibold, color: colors.subtle, fontSize: font.caption },

  stats: { flexDirection: "row", marginTop: vs(14), paddingTop: vs(12), borderTopWidth: 1, borderTopColor: colors.border },
  stat: { flex: 1, alignItems: "center" },
  statValue: { fontSize: s(17), fontWeight: weight.black, color: colors.brand },
  statLabel: { marginTop: 2, fontSize: font.caption, color: colors.muted },
  divider: { width: 1, backgroundColor: colors.border },
});
