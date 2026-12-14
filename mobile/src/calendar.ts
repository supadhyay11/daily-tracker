import React, { useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import * as Calendar from "expo-calendar";

export type Meeting = { id: string; title: string; start: Date; end?: Date; calendar?: string; allDay?: boolean };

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
) {
  const [notice, setNotice] = useState("");
  const [revision, refresh] = React.useReducer((n:number)=>n+1,0);
  useEffect(() => {
    if (!enabled || Platform.OS==="web") return;
    const sub = AppState.addEventListener("change", status => {
      if (status === "active") refresh();
    });
    return () => sub.remove();
  },[enabled]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const dateKey = selected.toDateString();
  useEffect(() => {
    setMeetings([]);
    setNotice("");
    if (!enabled) return;
    if (Platform.OS === "web") {
      setMeetings(dateKey === new Date().toDateString() ? demo() : []);
      return;
    }
    setNotice("Reading calendars…");
    let alive = true;
    (async () => {
      try {
        const perm = await Calendar.requestCalendarPermissions();
        if (!alive) return;
        if (perm.status !== "granted") {
          setNotice("Allow calendar access in your phone settings to see events here.");
          return;
        }
        const cals = await Calendar.getCalendars(
          Calendar.EntityTypes.EVENT,
        );
        const start = new Date(dateKey);
        start.setHours(0, 0, 0, 0);
        const end = new Date(start);
        end.setDate(end.getDate() + 1);
        if (!alive) return;
        if (!cals.length) {
          setNotice("No calendars found on this phone.");
          return;
        }
        const names = new Map(cals.map(c => [c.id, c.title]));
        const events = await Calendar.listEvents(
          cals.map((c) => c.id),
          start,
          end,
        );
        if (!alive) return;
        setNotice("");
        setMeetings(
          events
            .filter(e => new Date(e.startDate) < end && (new Date(e.endDate) > start || new Date(e.startDate) >= start))
            .map((e) => ({
              id: e.id + ":" + e.startDate,
              calendar: names.get(e.calendarId),
              allDay: e.allDay,
              title: e.title || "Untitled event",
              start: new Date(e.startDate), end: new Date(e.endDate),
            }))
            .sort((a, b) => a.start.getTime() - b.start.getTime()),
        );
      } catch {
        if (alive) setNotice("Couldn’t read your calendars. Check access in phone settings.");
      }
    })();
    return () => {
      alive = false;
    };
  }, [enabled, dateKey, revision]);
  return { meetings, notice, demo: Platform.OS === "web" };
}

export const fmtTime = (d: Date) =>
  d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
