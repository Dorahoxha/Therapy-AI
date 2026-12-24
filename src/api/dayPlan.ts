import API from "api/axios";

export type PlanTask = { id: string; text: string; done: boolean };

export type DayPlanDto = {
  date: string; // yyyy-MM-dd (the patient's local day)
  intention: string | null;
  tasks: PlanTask[];
  eveningRating: number | null; // 1..5
  eveningNote: string | null;
  moodScore: number | null; // that day's check-in score
};

export type DayPlanSummaryDto = {
  days: number;
  plannedDays: number;
  averageCompletionPercent: number | null;
  averageEveningRating: number | null;
  averageMoodOnPlannedDays: number | null;
  averageMoodOnOtherDays: number | null;
  moodDaysPlanned: number;
  moodDaysOther: number;
  recent: DayPlanDto[];
};

export type SaveDayPlan = Pick<DayPlanDto, "intention" | "tasks" | "eveningRating" | "eveningNote">;

export const getMyDayPlan = async (date: string) => (await API.get<DayPlanDto>(`/dayplan/my/${date}`)).data;
export const saveMyDayPlan = async (date: string, body: SaveDayPlan) =>
  (await API.put<DayPlanDto>(`/dayplan/my/${date}`, body)).data;
export const getMyDayPlanSummary = async (days = 30) =>
  (await API.get<DayPlanSummaryDto>("/dayplan/my/summary", { params: { days } })).data;
export const getPatientDayPlanSummary = async (patientId: number, days = 30) =>
  (await API.get<DayPlanSummaryDto>(`/dayplan/patient/${patientId}/summary`, { params: { days } })).data;
