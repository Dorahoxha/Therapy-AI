import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import API from "api/axios";
import { dateKeyOf } from "utils/dates";

export type AppointmentStatus = "Scheduled" | "InProgress" | "Completed" | "Cancelled" | "NoShow";

export type PatientAppointment = {
  id: number;
  /** local wall-clock start */
  startTime: Date;
  /** planned end (local), when the server sends it */
  endTime: Date | null;
  /** "YYYY-MM-DD" in local time */
  dateKey: string;
  type: string;
  status: AppointmentStatus;
  psychologistName: string | null;
};

const NUMERIC_STATUS: AppointmentStatus[] = ["Scheduled", "Completed", "Cancelled", "NoShow"];

function normalizeStatus(raw: unknown): AppointmentStatus {
  if (typeof raw === "number") return NUMERIC_STATUS[raw] ?? "Scheduled";
  const text = String(raw ?? "");
  if (/cancel/i.test(text)) return "Cancelled";
  if (/complet/i.test(text)) return "Completed";
  if (/no\s?show/i.test(text)) return "NoShow";
  if (/progress/i.test(text)) return "InProgress";
  return "Scheduled";
}

/** Appointments are "active" (can still happen) when they are scheduled or running. */
export const isActive = (a: PatientAppointment) => a.status === "Scheduled" || a.status === "InProgress";

type State = { loading: boolean; error: boolean; items: PatientAppointment[] };

/** The signed-in patient's own appointments, oldest first. Reloads whenever the screen gains focus. */
export function usePatientAppointments() {
  const [state, setState] = useState<State>({ loading: true, error: false, items: [] });
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await API.get("/Appointment/GetPatientAppointments");
      const list: any[] = Array.isArray(res.data) ? res.data : [];
      const items = list
        .map((a): PatientAppointment | null => {
          const start: string | undefined = a.startTime ?? a.StartTime;
          if (!start) return null;
          const time = new Date(start);
          if (isNaN(time.getTime())) return null;
          return {
            id: a.id ?? a.Id,
            startTime: time,
            endTime: a.endTime ?? a.EndTime ? new Date(a.endTime ?? a.EndTime) : null,
            dateKey: a.date ?? a.Date ?? dateKeyOf(start),
            type: a.type ?? a.Type ?? "therapy",
            status: normalizeStatus(a.status ?? a.Status),
            psychologistName: a.psychologistName ?? a.PsychologistName ?? null,
          };
        })
        .filter((a): a is PatientAppointment => a !== null)
        .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
      setState({ loading: false, error: false, items });
    } catch {
      setState((prev) => ({ ...prev, loading: false, error: true }));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return { ...state, refreshing, refresh, reload: load };
}
