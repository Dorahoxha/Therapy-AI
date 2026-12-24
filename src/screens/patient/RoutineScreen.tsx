import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { s, vs } from "react-native-size-matters";
import AppSaveView from "components/views/AppSaveView";
import { Card, ScreenHeader } from "components/ui";
import { useDayPlan } from "hooks/useDayPlan";
import { faceFor, isEvening } from "constants/dayPlan";
import { PatientHomeStackParams } from "navigation/types/navigation";
import { colors, font, radius, spacing, weight } from "styles/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

/** Daily routine hub: plan the day, then the guided exercises. */
export default function RoutineScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<PatientHomeStackParams>>();
  const { loaded, error, plan, planned, done, total } = useDayPlan();
  const evening = isEvening();

  const planStatus = !loaded || error
    ? undefined
    : evening && plan.eveningRating
      ? `Today felt ${faceFor(plan.eveningRating)?.label.toLowerCase()} ${faceFor(plan.eveningRating)?.emoji}`
      : evening
        ? "Evening · reflect on your day"
        : total > 0
          ? `${done} of ${total} done today`
          : planned
            ? "Intention set · add a few small steps"
            : "Not planned yet";

  return (
    <AppSaveView noPadding style={styles.screen} safeAreaStyle={styles.screen}>
      <ScreenHeader title="Routine" leftAction={{ type: "back", onPress: () => navigation.goBack() }} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.lead}>Small, steady habits make hard days easier. Start with one.</Text>

        <Tile
          icon="sunny-outline"
          title="Plan your day"
          text="Morning intention, small steps and an evening reflection."
          status={planStatus}
          progress={total > 0 ? done / total : undefined}
          onPress={() => navigation.navigate("PlanDay")}
        />
        <Tile
          icon="book-outline"
          title="Journal"
          text="Write down what's on your mind. Private unless you share."
          onPress={() => navigation.navigate("Journal")}
        />
        <Tile
          icon="leaf-outline"
          title="Mindful exercises"
          text="Short breathing, relaxation and sleep sessions."
          onPress={() => navigation.navigate("MindfulnessExercises")}
        />
        <Tile
          icon="analytics-outline"
          title="Mood history"
          text="See how your check-ins change over the weeks."
          onPress={() => navigation.navigate("MoodHistory")}
        />
      </ScrollView>
    </AppSaveView>
  );
}

function Tile({
  icon,
  title,
  text,
  status,
  progress,
  onPress,
}: {
  icon: IconName;
  title: string;
  text: string;
  status?: string;
  progress?: number;
  onPress: () => void;
}) {
  return (
    <Card style={styles.tile} onPress={onPress}>
      <View style={styles.tileIcon}>
        <Ionicons name={icon} size={s(24)} color={colors.brand} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.tileTitle}>{title}</Text>
        <Text style={styles.tileText}>{text}</Text>
        {!!status && <Text style={styles.status}>{status}</Text>}
        {progress !== undefined && (
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
        )}
      </View>
      <Ionicons name="chevron-forward" size={s(18)} color={colors.subtle} />
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) },
  lead: { fontSize: font.body, lineHeight: s(20), color: colors.muted, marginBottom: vs(14) },
  tile: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: vs(12), padding: s(16) },
  tileIcon: {
    width: s(48),
    height: s(48),
    borderRadius: s(16),
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  tileTitle: { fontSize: font.title, fontWeight: weight.heavy, color: colors.ink },
  tileText: { marginTop: 2, fontSize: font.small, lineHeight: s(18), color: colors.muted },
  status: { marginTop: vs(6), fontSize: font.caption, fontWeight: weight.bold, color: colors.brandAccent },
  track: { marginTop: 6, height: vs(6), borderRadius: radius.pill, backgroundColor: colors.surfaceSunken, overflow: "hidden" },
  fill: { height: "100%", borderRadius: radius.pill, backgroundColor: colors.brandAccent },
});
