import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import API from "api/axios";

export type MoodCheckInState =
  | { kind: "loading" }
  | { kind: "none" }                                   // no active template (or it could not be loaded)
  | { kind: "available"; templateId: number; title: string }
  | { kind: "done"; templateId: number; title: string; resultId: number | null; score: number | null };

/**
 * Today's mood check-in state for the Home card.
 * Re-checks every time Home gains focus, so the card flips to "done" right after submitting.
 */
export function useMoodCheckIn() {
  const [state, setState] = useState<MoodCheckInState>({ kind: "loading" });

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      (async () => {
        try {
          const tpl = await API.get("/moodtest/template/active");
          const templateId: number = tpl.data.id;
          const title: string = tpl.data.title ?? "Daily Check-In";

          const status = await API.get(`/moodtest/today/status/${templateId}`);
          if (cancelled) return;

          if (status.data.canSubmit) {
            setState({ kind: "available", templateId, title });
            return;
          }

          // Already done today: fetch the score for the card (best effort, the card works without it)
          const resultId: number | null = status.data.todayResultId ?? null;
          let score: number | null = null;
          if (resultId) {
            try {
              const result = await API.get(`/moodtest/result/${resultId}`);
              score = result.data.score ?? null;
            } catch {}
          }
          if (cancelled) return;
          setState({ kind: "done", templateId, title, resultId, score });
        } catch (e: any) {
          if (cancelled) return;
          // 404 = nobody published a template yet. Anything else: hide the card, don't break Home.
          setState({ kind: "none" });
        }
      })();

      return () => {
        cancelled = true;
      };
    }, [])
  );

  return state;
}
