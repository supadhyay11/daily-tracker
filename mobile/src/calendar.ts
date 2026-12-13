import { useEffect, useState } from "react";
import { Platform } from "react-native";
import * as Calendar from "expo-calendar";

export type Meeting = { id: string; title: string; start: Date };

// Demo meetings for the web preview only. Phones read the device calendar.
const demo = (): Meeting[] => {
  const d = new Date();
  const at = (h: number, m: number) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
  return [
    { id: "d1", title: "Design sync", start: at(9, 30) },
    { id: "d2", title: "Coffee w/ Sam", start: at(13, 0) },
    { id: "d3", title: "Focus block", start: at(15, 30) },
  ];
};

export function useTodayMeetings(
  enabled: boolean,
  selected = new Date(),
): { meetings: Meeting[]; demo: boolean } {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const dateKey = selected.toDateString();
  useEffect(() => {
    setMeetings([]);
    if (!enabled) return;
    if (Platform.OS === "web") {
      setMeetings(dateKey === new Date().toDateString() ? demo() : []);
      return;
    }
    let alive = true;
    (async () => {
      try {
        const perm = await Calendar.requestCalendarPermissionsAsync();
        if (perm.status !== "granted") return;
        const cals = await Calendar.getCalendarsAsync(
          Calendar.EntityTypes.EVENT,
        );
        const start = new Date(dateKey);
        start.setHours(0, 0, 0, 0);
        const end = new Date(start);
        end.setDate(end.getDate() + 1);
        const events = await Calendar.getEventsAsync(
          cals.map((c) => c.id),
          start,
          end,
        );
        if (!alive) return;
        setMeetings(
          events
            .filter((e) => !e.allDay)
            .map((e) => ({
              id: e.id,
              title: e.title,
              start: new Date(e.startDate),
            }))
            .sort((a, b) => a.start.getTime() - b.start.getTime()),
        );
      } catch {
        // Calendar is optional; the screen works without it.
      }
    })();
    return () => {
      alive = false;
    };
  }, [enabled, dateKey]);
  return { meetings, demo: Platform.OS === "web" };
}

export const fmtTime = (d: Date) =>
  d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
