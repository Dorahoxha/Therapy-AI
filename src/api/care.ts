import API from "api/axios";

export type PsychologistPublic = {
  psychologistId: number;
  fullName: string;
  bio: string | null;
  yearsOfExperience: number;
  isAvailable: boolean;
  patientCount: number;
};

export type MyRequest = {
  id: number;
  psychologistId: number | null;
  psychologistName: string | null;
  reason: string | null;
  status: "Active" | "Approved" | "Rejected" | "Cancelled" | string;
  created: string;
};

export type AdminRequest = {
  id: number;
  patientId: number;
  patientName: string;
  psychologistId: number | null;
  psychologistName: string | null;
  reason: string | null;
  status: string;
  created: string;
};

export type AuditEntry = { id: number; at: string; actor: string; action: string; target: string | null; description: string | null };

// patients
export const getAvailablePsychologists = async () => (await API.get<PsychologistPublic[]>("/psychologists/available")).data;
/** null when the patient has no psychologist yet (204). */
export const getMyPsychologist = async () => {
  const res = await API.get<PsychologistPublic>("/psychologists/mine");
  return res.status === 204 ? null : res.data;
};
export const getMyRequest = async () => {
  const res = await API.get<MyRequest>("/psychologists/requests/my");
  return res.status === 204 ? null : res.data;
};
export const requestPsychologist = (psychologistId: number | null, reason: string) =>
  API.post("/psychologists/requests", { psychologistId, reason });
export const cancelMyRequest = () => API.delete("/psychologists/requests/my");

// psychologists
export const getMyPsychologistProfile = async () => (await API.get<PsychologistPublic>("/psychologists/me")).data;
export const updateMyPsychologistProfile = (body: { bio: string; yearsOfExperience: number; isAvailable: boolean }) =>
  API.put("/psychologists/me", body);

// admin
export const getAdminRequests = async (status = "Active") => (await API.get<AdminRequest[]>("/admin/requests", { params: { status } })).data;
export const approveRequest = (id: number, psychologistId: number) => API.post(`/admin/requests/${id}/approve`, { psychologistId });
export const declineRequest = (id: number, reason: string) => API.post(`/admin/requests/${id}/decline`, { reason });
export const getAuditLog = async (take = 150) => (await API.get<AuditEntry[]>("/admin/audit", { params: { take } })).data;
export const updateUser = (userId: number, body: { firstName: string; lastName: string; email: string }) => API.put(`/admin/users/${userId}`, body);
