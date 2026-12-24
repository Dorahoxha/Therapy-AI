import API from "api/axios";

export type JournalListItem = {
  id: number;
  title: string;
  preview: string;
  moodEmoji: string | null;
  tags: string[];
  isShared: boolean;
  createdAt: string;
  updatedAt: string | null;
};

export type JournalEntry = JournalListItem & { content: string; sharedAt: string | null };

export type SaveJournal = {
  title: string | null;
  content: string;
  moodEmoji: string | null;
  tags: string[];
  isShared: boolean;
};

export const listMyJournal = async (search?: string) =>
  (await API.get<JournalListItem[]>("/journal/my", { params: search ? { search } : {} })).data;
export const getMyJournalEntry = async (id: number) => (await API.get<JournalEntry>(`/journal/my/${id}`)).data;
export const createJournalEntry = async (body: SaveJournal) => (await API.post<JournalEntry>("/journal/my", body)).data;
export const updateJournalEntry = async (id: number, body: SaveJournal) =>
  (await API.put<JournalEntry>(`/journal/my/${id}`, body)).data;
export const deleteJournalEntry = async (id: number) => API.delete(`/journal/my/${id}`);
export const getPatientSharedJournal = async (patientId: number) =>
  (await API.get<JournalEntry[]>(`/journal/patient/${patientId}/shared`)).data;
