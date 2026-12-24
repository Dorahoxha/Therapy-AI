import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { DayPlanDto, getMyDayPlan, PlanTask, saveMyDayPlan } from "api/dayPlan";
import { localDateKey } from "utils/dates";
import { MAX_TASKS } from "constants/dayPlan";

export type { PlanTask };
export { MAX_TASKS };

type SaveState = "idle" | "saving" | "saved" | "error";

const empty = (date: string): DayPlanDto => ({
  date,
  intention: "",
  tasks: [],
  eveningRating: null,
  eveningNote: "",
  moodScore: null,
});

/**
 * Today's plan (intention, small steps, evening reflection), stored on the server so the psychologist can follow it.
 * Edits are saved shortly after the user stops typing; leaving the screen saves anything still pending.
 */
export function useDayPlan() {
  const [plan, setPlan] = useState<DayPlanDto>(() => empty(localDateKey()));
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");

  const latest = useRef(plan);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirty = useRef(false);

  const save = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!dirty.current) return;
    dirty.current = false;
    const p = latest.current;
    setSaveState("saving");
    try {
      await saveMyDayPlan(p.date, {
        intention: p.intention,
        tasks: p.tasks,
        eveningRating: p.eveningRating,
        eveningNote: p.eveningNote,
      });
      setSaveState("saved");
    } catch {
      dirty.current = true; // try again with the next change or when leaving
      setSaveState("error");
    }
  }, []);

  const load = useCallback(async () => {
    const date = localDateKey();
    try {
      setError(false);
      const p = await getMyDayPlan(date);
      const next = { ...p, intention: p.intention ?? "", eveningNote: p.eveningNote ?? "" };
      latest.current = next;
      setPlan(next);
    } catch {
      setError(true);
    } finally {
      setLoaded(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      return () => {
        save(); // flush pending edits when the screen loses focus
      };
    }, [load, save])
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  /** Apply a change locally and save it a moment later (typing does not send a request per letter). */
  const update = useCallback(
    (change: (p: DayPlanDto) => DayPlanDto, delay = 700) => {
      const next = change(latest.current);
      latest.current = next;
      setPlan(next);
      dirty.current = true;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(save, delay);
    },
    [save]
  );

  const setIntention = (intention: string) => update((p) => ({ ...p, intention }));
  const addTask = (text: string) =>
    update(
      (p) =>
        p.tasks.length >= MAX_TASKS || !text.trim()
          ? p
          : { ...p, tasks: [...p.tasks, { id: `${Date.now()}`, text: text.trim(), done: false }] },
      0
    );
  const toggleTask = (id: string) =>
    update((p) => ({ ...p, tasks: p.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) }), 300);
  const removeTask = (id: string) => update((p) => ({ ...p, tasks: p.tasks.filter((t) => t.id !== id) }), 0);
  const setRating = (rating: number) =>
    update((p) => ({ ...p, eveningRating: p.eveningRating === rating ? null : rating }), 0);
  const setEveningNote = (note: string) => update((p) => ({ ...p, eveningNote: note }));

  const done = plan.tasks.filter((t) => t.done).length;
  const planned = !!plan.intention?.trim() || plan.tasks.length > 0;

  return {
    plan,
    loaded,
    error,
    saveState,
    planned,
    done,
    total: plan.tasks.length,
    reload: load,
    setIntention,
    addTask,
    toggleTask,
    removeTask,
    setRating,
    setEveningNote,
  };
}
