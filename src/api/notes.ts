import API from "api/axios";

export type SessionNote = {
  id: number;
  appointmentId: number | null; // null = general note about the patient
  content: string;
  createdAt: string;
  updatedAt: string | null;
  isLocked: boolean;
};

/** The signed-in psychologist's own notes for one of their patients (the server refuses other patients). */
export const getPatientNotes = async (patientId: number) =>
  (await API.get<SessionNote[]>(`/notes/patient/${patientId}`)).data;

export const createNote = (patientId: number, content: string, appointmentId?: number | null) =>
  API.post("/notes", { patientId, appointmentId: appointmentId ?? null, content });

export const updateNote = (id: number, content: string) => API.put(`/notes/${id}`, { content });
export const lockNote = (id: number) => API.post(`/notes/${id}/lock`, {});
export const deleteNote = (id: number) => API.delete(`/notes/${id}`);

/** Server messages come back as plain strings; fall back to a generic hint. */
export const errorText = (e: any, fallback = "Please check your connection and try again.") =>
  typeof e?.response?.data === "string" && e.response.data ? e.response.data : fallback;
