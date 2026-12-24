import React from "react";
import HeroCard from "components/home/HeroCard";
import type { MoodCheckInState } from "hooks/useMoodCheckIn";

type Props = {
  state: MoodCheckInState;
  onStart: (templateId: number) => void;
  onViewResult: (resultId: number) => void;
};

/** Today's mood check-in as the hero card: start it, or see today's result. Nothing while loading or without a template. */
export default function MoodCheckInCard({ state, onStart, onViewResult }: Props) {
  if (state.kind === "loading" || state.kind === "none") return null;

  if (state.kind === "available") {
    return (
      <HeroCard
        chip="~1 min"
        title={state.title}
        subtitle="How are you feeling today?"
        actionLabel="Start"
        onPress={() => onStart(state.templateId)}
      />
    );
  }

  const { resultId, score } = state;
  return (
    <HeroCard
      chip="Done today ✓"
      title="Today's check-in"
      subtitle={score != null ? `Your score today: ${score}` : "Thank you for checking in"}
      actionLabel={resultId ? "View result" : undefined}
      onPress={resultId ? () => onViewResult(resultId) : undefined}
    />
  );
}
