import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { getMindfulnessExercises, MindfulnessExerciseListDto } from "api/dto/mindfulness";
import API from "api/axios";

export type SelfCareState = {
  loading: boolean;
  exercises: MindfulnessExerciseListDto[];
  /** consecutive days with a completed exercise (0 when unknown) */
  streakDays: number;
};

const MAX_CARDS = 8;

/** Published mindfulness exercises for the Home carousel, plus the patient's streak. Failures just hide the section. */
export function useSelfCare(): SelfCareState {
  const [state, setState] = useState<SelfCareState>({ loading: true, exercises: [], streakDays: 0 });

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        const [list, progress] = await Promise.allSettled([
          getMindfulnessExercises(),
          API.get("/mindfulness/my-progress"),
        ]);
        if (cancelled) return;
        setState({
          loading: false,
          exercises: list.status === "fulfilled" ? list.value.slice(0, MAX_CARDS) : [],
          streakDays: progress.status === "fulfilled" ? progress.value.data.currentStreakDays ?? 0 : 0,
        });
      })();
      return () => {
        cancelled = true;
      };
    }, [])
  );

  return state;
}
