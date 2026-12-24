import api from "api/axios";


// Exercises

export type MindfulnessExerciseListDto = {
  id: number;
  title: string;
  thumbnailUrl?: string | null;
  durationInMinutes: number;
  category: string;
  level: string;
  mediaType: string;
  mediaProvider: string;
};

export type MindfulnessExerciseDetailsDto = {
  id: number;
  title: string;
  description: string;
  thumbnailUrl?: string | null;
  durationInMinutes: number;
  category: string;
  level: string;
  mediaType: string;
  mediaProvider: string;
  playbackUrl: string;
  embedUrl?: string | null;
  watchUrl?: string | null;
};

export async function getMindfulnessExercises() {
  const res = await api.get<MindfulnessExerciseListDto[]>(
    "/mindfulness/exercises"
  );
  return res.data;
}

export async function getMindfulnessExerciseById(id: number) {
  const res = await api.get<MindfulnessExerciseDetailsDto>(
    `/mindfulness/exercises/${id}`
  );
  return res.data;
}

// Sessions


export type MindfulSessionListItemDto = {
  id: number;
  exerciseId: number;
  exerciseTitle: string;
  category: string;
  startedAt: string;
  completedAt?: string | null;
  isCompleted: boolean;
  actualDurationSeconds?: number | null;
  completionPercent?: number | null;
};

export type MyProgressDto = {
  totalSessions: number;
  completedSessions: number;
  totalMinutesCompleted: number;
  currentStreakDays: number;
  bestStreakDays: number;
  completedByCategory: Record<string, number>;
};

export async function getMyMindfulSessions(from?: string, to?: string) {
  const params: any = {};
  if (from) params.from = from;
  if (to) params.to = to;

  const res = await api.get<MindfulSessionListItemDto[]>(
    "/mindfulness/my-sessions",
    { params }
  );
  return res.data;
}

export async function getMyMindfulProgress(from?: string, to?: string) {
  const params: any = {};
  if (from) params.from = from;
  if (to) params.to = to;

  const res = await api.get<MyProgressDto>("/mindfulness/my-progress", { params });
  return res.data;
}

// Sessions , start/completed

export async function startMindfulSession(exerciseId: number) {
  const res = await api.post<{ sessionId: number; startedAt: string }>(
    `/mindfulness/exercises/${exerciseId}/sessions/start`
  );
  return res.data;
}

export async function completeMindfulSession(sessionId: number, payload: any) {
  await api.post(`/mindfulness/sessions/${sessionId}/complete`, payload);
}

// management , psychologist and admin

export type MindfulnessExerciseAdminDto = {
  id: number;
  title: string;
  description: string;
  category: string;
  level: string;
  durationInMinutes: number;
  mediaType: string;
  mediaProvider: string;
  mediaUrl?: string | null;
  thumbnailUrl?: string | null;
  isPublished: boolean;
  createdAt: string;
};

export type CreateMindfulnessExerciseRequest = {
  title: string;
  description: string;
  category: number;
  level: number;
  durationInMinutes: number;
  mediaType: number;
  thumbnailUrl?: string | null;
  /** YouTube link; uploaded files go through uploadExerciseMedia instead */
  mediaUrl?: string | null;
};

export type UpdateMindfulnessExerciseRequest = CreateMindfulnessExerciseRequest & {
  isPublished?: boolean | null;
};

export async function getManageExercises(mine: boolean) {
  const res = await api.get<MindfulnessExerciseAdminDto[]>(
    `/mindfulness/exercises/manage`,
    { params: { mine } }
  );
  return res.data;
}

export async function createExercise(payload: CreateMindfulnessExerciseRequest) {


  const res = await api.post<MindfulnessExerciseAdminDto>(
    `/mindfulness/exercises`,
    payload
  );


  return res.data;
}

export async function updateExercise(id: number, payload: UpdateMindfulnessExerciseRequest) {
  const res = await api.put<MindfulnessExerciseAdminDto>(
    `/mindfulness/exercises/${id}`,
    payload
  );
  return res.data;
}

export async function publishExercise(id: number, publish: boolean) {
  await api.patch(`/mindfulness/exercises/${id}/publish`, null, { params: { publish } });
}

export async function deleteExercise(id: number) {
  await api.delete(`/mindfulness/exercises/${id}`);
}

// Upload multipart/form-data
export async function uploadExerciseMedia(id: number, file: any) {
  const form = new FormData();
  form.append("file", file as any);

  const res = await api.post<MindfulnessExerciseAdminDto>(
    `/mindfulness/exercises/${id}/upload`,
    form,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  );
  return res.data;
}
