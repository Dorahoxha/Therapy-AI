import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import API from "api/axios";

export type NextAppointment = { id: number; startTime: Date; type: string; psychologistName: string | null };

export type NextAppointmentState =
  | { kind: "loading" }
  | { kind: "none" }
  | { kind: "error" }
  | { kind: "some"; appointment: NextAppointment };

const INACTIVE = /cancel|complet|no\s?show/i;

/** The patient's next upcoming, still-active appointment. Re-checked whenever Home gains focus. */
export function useNextAppointment() {
  const [state, setState] = useState<NextAppointmentState>({ kind: "loading" });

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        try {
          const res = await API.get("/Appointment/GetPatientAppointments");
          const list: any[] = Array.isArray(res.data) ? res.data : [];
          const now = Date.now();
          const upcoming = list
            .filter((a) => !INACTIVE.test(String(a.status ?? a.Status ?? "")))
            .map((a) => ({
              id: a.id ?? a.Id,
              startTime: new Date(a.startTime ?? a.StartTime),
              type: a.type ?? a.Type ?? "therapy",
              psychologistName: a.psychologistName ?? a.PsychologistName ?? null,
            }))
            .filter((a) => !isNaN(a.startTime.getTime()) && a.startTime.getTime() >= now)
            .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());

          if (cancelled) return;
          setState(upcoming.length ? { kind: "some", appointment: upcoming[0] } : { kind: "none" });
        } catch {
          if (!cancelled) setState({ kind: "error" });
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [])
  );

  return state;
}
