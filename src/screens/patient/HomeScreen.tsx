import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, ScrollView, StyleSheet, View } from "react-native";
import HomeSkeleton from "components/home/HomeSkeleton";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { vs } from "react-native-size-matters";
import HomeHeader from "components/home/HomeHeader";
import HomeUpdatesModal from "components/home/HomeUpdatesModal";
import MoodCheckInCard from "components/home/MoodCheckInCard";
import DayRhythmCard from "components/home/DayRhythmCard";
import { useDayPlan } from "hooks/useDayPlan";
import NextAppointmentCard from "components/home/NextAppointmentCard";
import QuickTools, { QuickTool } from "components/home/QuickTools";
import SelfCareCarousel from "components/home/SelfCareCarousel";
import { SectionTitle } from "components/ui";
import { colors, spacing } from "styles/theme";
import { PatientHomeStackParams } from "navigation/types/navigation";
import { HomeUpdate, useHomeUpdates } from "hooks/useHomeUpdates";
import { useMoodCheckIn } from "hooks/useMoodCheckIn";
import { useNextAppointment } from "hooks/useNextAppointment";
import { useOpenTherapistChat } from "hooks/useOpenTherapistChat";
import { useSelfCare } from "hooks/useSelfCare";

type Nav = NativeStackNavigationProp<PatientHomeStackParams>;

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const mood = useMoodCheckIn();
  const nextAppointment = useNextAppointment();
  const therapist = useOpenTherapistChat();
  const selfCare = useSelfCare();
  const dayPlan = useDayPlan();

  // Show the cards together once their first load is done (or after 4 s at most), instead of one by one.
  const loaded =
    mood.kind !== "loading" &&
    nextAppointment.kind !== "loading" &&
    !selfCare.loading &&
    dayPlan.loaded;
  const [ready, setReady] = useState(false);
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (ready) return;
    if (loaded) {
      setReady(true);
      return;
    }
    const timer = setTimeout(() => setReady(true), 4000);
    return () => clearTimeout(timer);
  }, [loaded, ready]);
  useEffect(() => {
    if (ready)
      Animated.timing(fade, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }).start();
  }, [ready, fade]);

  // only while Home is on screen: leaving Home before the popup appears postpones it until you come back
  const isFocused = useIsFocused();
  const updates = useHomeUpdates(ready && isFocused);

  const openUpdate = useCallback(
    (item: HomeUpdate) => {
      updates.close();
      // small delay so the modal is gone before the screen changes
      setTimeout(
        () =>
          navigation.navigate(
            item.isLocalReminder ? "Calendar" : "Notifications",
          ),
        200,
      );
    },
    [navigation, updates],
  );

  // Order matters: the first two are what the patient sees without swiping.
  const tools: QuickTool[] = [
    {
      key: "therapist",
      label: "Therapist",
      icon: "people",
      caption: "Message your psychologist",
      colors: ["#2F6F83", "#4494B0"],
      onPress: therapist.open,
    },
    {
      key: "journal",
      label: "Journal",
      icon: "book",
      caption: "Write it down",
      colors: ["#B05A7A", "#7E3A5F"],
      onPress: () => navigation.navigate("Journal"),
    },
    {
      key: "routine",
      label: "Routine",
      icon: "sunny",
      caption: "Plan and reflect",
      colors: ["#D48C4E", "#B0603E"],
      onPress: () => navigation.navigate("Routine"),
    },
    {
      key: "mood",
      label: "Mood history",
      icon: "analytics",
      caption: "Your check-ins",
      colors: ["#6468C9", "#3D3E96"],
      onPress: () => navigation.navigate("MoodHistory"),
    },
    {
      key: "progress",
      label: "My progress",
      icon: "trophy",
      caption: "Streak and minutes",
      colors: ["#5E9A62", "#2F6F4F"],
      onPress: () => navigation.navigate("MindfulnessProgress"),
    },
  ];

  return (
    <View style={styles.screen}>
      <HomeUpdatesModal
        visible={updates.visible}
        items={updates.items}
        onClose={updates.close}
        onMarkRead={updates.markAllRead}
        onOpenItem={openUpdate}
        onViewAll={() => {
          updates.close();
          navigation.navigate("Notifications");
        }}
      />

      <HomeHeader onCrisisPress={() => navigation.navigate("CrisisHelp")} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {!ready ? (
          <HomeSkeleton />
        ) : (
          <Animated.View style={{ opacity: fade }}>
            <MoodCheckInCard
              state={mood}
              onStart={() => navigation.navigate("MoodTest")}
              onViewResult={(resultId) =>
                navigation.navigate("MoodTestResult", { resultId })
              }
            />

            <DayRhythmCard
              loaded={dayPlan.loaded}
              error={dayPlan.error}
              intention={dayPlan.plan.intention}
              done={dayPlan.done}
              total={dayPlan.total}
              eveningRating={dayPlan.plan.eveningRating}
              onPress={() => navigation.navigate("PlanDay")}
            />

            <NextAppointmentCard
              state={nextAppointment}
              onPress={() => navigation.navigate("Calendar")}
            />

            <SelfCareCarousel
              exercises={selfCare.exercises}
              streakDays={selfCare.streakDays}
              onOpen={(id) =>
                navigation.navigate("MindfulnessExerciseDetails", { id })
              }
              onViewAll={() => navigation.navigate("MindfulnessExercises")}
            />

            <SectionTitle>Your tools</SectionTitle>
            <QuickTools tools={tools} />
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.lg, paddingBottom: vs(40) }, // room above the tab bar
});
