/**
 * Date helpers for appointments.
 * The backend sends appointment times as local wall-clock time without a timezone ("2026-12-24T14:30:00"),
 * and JavaScript parses that as local time. The day must therefore be taken from the string / local fields,
 * never from toISOString(), which converts to UTC and can move an evening session to the next day
 * (or make "today" wrong for a few hours around midnight).
 */

const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" of a Date in the device's local time. */
export function localDateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "YYYY-MM-DD" of an API timestamp, read straight from the text (no timezone conversion). */
export function dateKeyOf(apiValue: string): string {
  return apiValue.slice(0, 10);
}

/** Builds a local Date from a "YYYY-MM-DD" key (avoids new Date("2026-12-24"), which is parsed as UTC). */
export function dateFromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** "Today", "Tomorrow" or "Thursday, 24 Dec". */
export function friendlyDay(key: string): string {
  const today = localDateKey();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (key === today) return "Today";
  if (key === localDateKey(tomorrow)) return "Tomorrow";
  return dateFromKey(key).toLocaleDateString([], { weekday: "long", day: "numeric", month: "short" });
}

export function timeLabel(d: Date): string {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/**
 * Reads a timestamp from the server. The backend stores UTC but often sends it without a "Z",
 * and `new Date("2026-12-24T09:30:00")` would then be read as local time (an hour off here).
 */
export function parseServerTime(value: string): Date {
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/i.test(value);
  return new Date(hasZone || !value.includes("T") ? value : `${value}Z`);
}

/** Messenger-style day label for chat: "Today", "Yesterday", "Last Friday", then "Fri 12 Dec" (with the year if it is not this one). */
export function chatDayLabel(d: Date): string {
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((startOf(new Date()) - startOf(d)) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `Last ${d.toLocaleDateString("en-GB", { weekday: "long" })}`;
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
}

/** "09:30" */
export function clockTime(d: Date): string {
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}
