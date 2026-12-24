import type { BadgeKind } from "components/ui";

export type AppointmentStatus = "Scheduled" | "InProgress" | "Completed" | "Cancelled" | "NoShow" | "Unknown";

// Backend enum order: Scheduled = 0, Completed = 1, Cancelled = 2, NoShow = 3, InProgress = 4
const BY_NUMBER: AppointmentStatus[] = ["Scheduled", "Completed", "Cancelled", "NoShow", "InProgress"];

/** Lists send the status as a name ("Scheduled"), the details endpoint as a number (0). Accept both. */
export function normalizeAppointmentStatus(raw: unknown): AppointmentStatus {
  if (typeof raw === "number") return BY_NUMBER[raw] ?? "Unknown";
  const s = String(raw ?? "").toLowerCase().replace(/[\s_-]/g, "");
  if (s === "scheduled") return "Scheduled";
  if (s === "inprogress") return "InProgress";
  if (s === "completed") return "Completed";
  if (s.startsWith("cancel")) return "Cancelled";
  if (s === "noshow") return "NoShow";
  return "Unknown";
}

const BADGES: Record<AppointmentStatus, { text: string; kind: BadgeKind }> = {
  Scheduled: { text: "Scheduled", kind: "info" },
  InProgress: { text: "In progress", kind: "info" },
  Completed: { text: "Completed", kind: "good" },
  Cancelled: { text: "Cancelled", kind: "bad" },
  NoShow: { text: "Missed", kind: "warn" },
  Unknown: { text: "—", kind: "neutral" },
};

export const appointmentBadge = (s: AppointmentStatus) => BADGES[s];

// Same rules as the server (AppointmentService.ChangeStatusAsync)
export const CHECK_IN_EARLY_MIN = 15;
export const NO_SHOW_AFTER_MIN = 20;
