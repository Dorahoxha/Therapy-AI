import API from "api/axios";

export type AdminOverview = {
  patients: number;
  psychologists: number;
  patientsWithoutPsychologist: number;
  exercisesWaiting: number;
  deactivatedAccounts: number;
  sessionsThisWeek: number;
  pendingRequests: number;
};

export type AdminUser = {
  userId: number;
  fullName: string;
  email: string | null;
  role: "Patient" | "Psychologist" | "Admin" | string;
  isActive: boolean;
  createdAt: string;
  patientId: number | null;
  psychologistId: number | null; // the patient's assigned psychologist
  psychologistName: string | null;
  ownPsychologistId: number | null; // for psychologist accounts
  patientCount: number | null;
};

export type TemporaryPassword = { email: string; temporaryPassword: string };

export const getAdminOverview = async () => (await API.get<AdminOverview>("/admin/overview")).data;
export const getAdminUsers = async (role?: string, search?: string) =>
  (await API.get<AdminUser[]>("/admin/users", { params: { role, search: search || undefined } })).data;
export const createPsychologist = async (body: { firstName: string; lastName: string; email: string }) =>
  (await API.post<TemporaryPassword>("/admin/psychologists", body)).data;
export const assignPsychologist = (patientId: number, psychologistId: number | null) =>
  API.put(`/admin/patients/${patientId}/psychologist`, { psychologistId });
export const deactivateUser = (userId: number) => API.post(`/admin/users/${userId}/deactivate`, {});
export const activateUser = (userId: number) => API.post(`/admin/users/${userId}/activate`, {});
export const resetUserPassword = async (userId: number) =>
  (await API.post<TemporaryPassword>(`/admin/users/${userId}/reset-password`, {})).data;

export const adminError = (e: any, fallback = "Please try again.") =>
  typeof e?.response?.data === "string" && e.response.data ? e.response.data : fallback;
