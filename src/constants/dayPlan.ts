/** Evening reflection scale, 1 (hard day) to 5 (good day). */
export const DAY_FACES = [
  { value: 1, emoji: "😣", label: "Very hard" },
  { value: 2, emoji: "🙁", label: "Hard" },
  { value: 3, emoji: "😐", label: "Okay" },
  { value: 4, emoji: "🙂", label: "Good" },
  { value: 5, emoji: "😄", label: "Great" },
] as const;

export const faceFor = (rating: number | null | undefined) => DAY_FACES.find((f) => f.value === rating);

/** From this hour on the app asks for the evening reflection instead of the morning plan. */
export const EVENING_HOUR = 17;
export const isEvening = (d = new Date()) => d.getHours() >= EVENING_HOUR;

export const MAX_TASKS = 5;
