import { useCallback, useEffect, useRef, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { useFocusEffect } from "@react-navigation/native";
import API from "api/axios";
import { localDateKey } from "utils/dates";
import { notificationEvents } from "utils/notificationEvents";

export type HomeUpdate = {
  id: string;
  /** server notification id; absent for local reminders such as "appointment today" */
  notificationId?: number;
  title: string;
  body: string;
  isLocalReminder: boolean;
};

const STATUS_WORDS = ["cancel", "cancelled", "canceled", "anull", "u anulua", "status", "changed", "ndrysh"];

function isImportant(n: any): boolean {
  if (n.isRead) return false;
  const text = `${n.title ?? ""} ${n.body ?? ""}`.toLowerCase();
  if (STATUS_WORDS.some((w) => text.includes(w))) return true;
  const created = new Date(n.createdAt);
  const now = new Date();
  return (
    created.getFullYear() === now.getFullYear() &&
    created.getMonth() === now.getMonth() &&
    created.getDate() === now.getDate()
  );
}


async function loadImportantNotifications(): Promise<HomeUpdate[]> {
  const res = await API.get("/notifications/getMyNotifications");
  const list: any[] = Array.isArray(res.data) ? res.data : [];
  return list
    .filter(isImportant)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 3)
    .map((n) => ({
      id: `n-${n.id}`,
      notificationId: n.id,
      title: n.title ?? "",
      body: n.body ?? "",
      isLocalReminder: false,
    }));
}

async function loadTodayAppointments(): Promise<HomeUpdate[]> {
  const res = await API.get("/Appointment/GetPatientAppointments");
  const list: any[] = Array.isArray(res.data) ? res.data : [];
  const key = localDateKey();
  return list
    .filter((a) => (a.date ?? a.Date) === key)
    .slice(0, 2)
    .map((a) => {
      const start = a.startTime ?? a.StartTime;
      const time = new Date(start).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      return {
        id: `appt-${a.id ?? a.Id}`,
        title: "Appointment today",
        body: `${a.type ?? a.Type ?? "therapy"} • ${time}`,
        isLocalReminder: true,
      };
    });
}

const SEEN_KEY = "homeUpdatesSeen";
const SHOW_DELAY_MS = 5000; // let the patient look at Home first; the popup comes a few seconds later

async function readSeen(): Promise<string[]> {
  try {
    const raw = await SecureStore.getItemAsync(SEEN_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
async function rememberSeen(ids: string[]) {
  const seen = await readSeen();
  // keep the list short; old ids no longer matter
  const next = [...new Set([...ids, ...seen])].slice(0, 50);
  await SecureStore.setItemAsync(SEEN_KEY, JSON.stringify(next)).catch(() => {});
}

/**
 * The "Important updates" popup on Home: unread important notifications + today's appointments.
 * - waits until Home has finished loading and is on screen (`ready`), then 5 seconds, so it never interrupts the first look;
 * - shows only items the patient has not been shown before, so it does not reappear on every sign-in.
 */
export function useHomeUpdates(ready = true) {
  const [items, setItems] = useState<HomeUpdate[]>([]);
  const [visible, setVisible] = useState(false);
  const loadedOnce = useRef(false);
  const shown = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (loadedOnce.current) return;
      loadedOnce.current = true;

      (async () => {
        const [appts, notifs, seen] = await Promise.all([
          loadTodayAppointments().catch(() => [] as HomeUpdate[]),
          loadImportantNotifications().catch(() => [] as HomeUpdate[]),
          readSeen(),
        ]);
        const fresh = [...appts, ...notifs].filter((x) => !seen.includes(x.id)).slice(0, 4);
        if (fresh.length > 0) setItems(fresh);
      })();
    }, [])
  );

  useEffect(() => {
    if (!ready || shown.current || items.length === 0) return;
    const timer = setTimeout(() => {
      shown.current = true;
      setVisible(true);
      rememberSeen(items.map((x) => x.id));
    }, SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [ready, items]);

  const close = useCallback(() => setVisible(false), []);

  /** Marks the real notifications as read (local reminders have nothing to mark) and closes. */
  const markAllRead = useCallback(async () => {
    const real = items.filter((x) => x.notificationId != null);
    try {
      await Promise.allSettled(real.map((n) => API.post(`/notifications/${n.notificationId}/read`, {})));
      notificationEvents.emit();
    } finally {
      setVisible(false);
      setItems([]);
    }
  }, [items]);

  return { items, visible, close, markAllRead };
}
