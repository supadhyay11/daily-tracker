import { AppState, Platform } from 'react-native';
import * as N from 'expo-notifications';
import { useEffect, useState } from 'react';
import { dayKey } from './storage';
import { useStore } from './store';
import {logHabit} from './planning';
import { plan, quiet } from './reminderPlan';

const phone = Platform.OS !== 'web';
const channelId = 'routine';
if (phone)
  N.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });

export async function permission(ask = false) {
  if (!phone) return 'preview';
  if (Platform.OS === 'android')
    await N.setNotificationChannelAsync(channelId, {
      name: 'Daily reminders',
      importance: N.AndroidImportance.DEFAULT,
    });
  const current = await N.getPermissionsAsync();
  if (!ask || current.granted || !current.canAskAgain) return current.status;
  return (await N.requestPermissionsAsync()).status;
}

let queue = Promise.resolve();
let generation = 0;
export function useReminders(open: (kind: string) => void) {
  const s = useStore();
  const [revision, refresh] = useState(0);
  const [issue, setIssue] = useState(false);
  const [snoozes, setSnoozes] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!phone || !s.ready || !s.settings.onboarded) return;
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') refresh((n) => n + 1);
    });
    const respond = (event: N.NotificationResponse) => {
      const { kind, key, item } = event.notification.request.content.data ?? {};
      if (typeof kind !== 'string') return;
      N.clearLastNotificationResponse();
      if (event.actionIdentifier === N.DEFAULT_ACTION_IDENTIFIER) return open(kind);
      if (
        kind !== 'habit' ||
        key !== dayKey() ||
        typeof item !== 'string' ||
        !s.habits.some((h) => h.id === item)
      )
        return;
      if (event.actionIdentifier === 'done') {
        s.setToday(d=>{const h=s.habits.find(h=>h.id===item);return h&&!d.done.includes(item)?logHabit(d,h,h.target??1):d});
      } else if (event.actionIdentifier === 'later') {
        const at = Date.now() + 600000;
        setSnoozes((old) => ({ ...old, [item]: at }));
      } else if (event.actionIdentifier === 'skip') setSnoozes((old) => ({ ...old, [item]: 0 }));
    };
    const listener = N.addNotificationResponseReceivedListener(respond);
    const last = N.getLastNotificationResponse();
    if (last) respond(last);
    return () => {
      sub.remove();
      listener.remove();
    };
  }, [s.ready, s.settings.onboarded, s.habits, s.todayKey]);

  useEffect(() => {
    if (!phone || !s.ready) return;
    const id = ++generation;
    queue = queue
      .then(async () => {
        if (id !== generation) return;
        const pending = await N.getAllScheduledNotificationsAsync();
        const enabled =
          s.settings.onboarded && !s.settings.reminders?.paused && (await permission()) === 'granted';
        const events = enabled ? plan(s.settings, s.habits, s.tasks, s.days) : [];
        // Recover outstanding snoozes even after the privacy gate remounts the shell.
        const extra: Record<string, number> = {};
        for (const req of pending) {
          const data = req.content.data;
          if (
            data?.kind === 'habit' &&
            typeof data.item === 'string' &&
            typeof data.snoozedUntil === 'number'
          )
            extra[data.item] = data.snoozedUntil;
        }
        for (const [item, at] of Object.entries({ ...extra, ...snoozes })) {
          if (
            enabled &&
            at > Date.now() &&
            dayKey(new Date(at)) === dayKey() &&
            !quiet(s.settings, new Date(at)) &&
            s.settings.habitReminders &&
            s.habits.some((h) => h.id === item) &&
            !s.today.done.includes(item) &&
            (s.settings.reminders?.weekends !== false || ![0, 6].includes(new Date().getDay()))
          ) {
            events.push({
              kind: 'habit',
              key: dayKey(),
              item,
              at,
              body: 'Ready for a small step?',
              snoozedUntil: at,
            });
          }
        }
        const desired = new Map(
          events
            .sort((a, b) => a.at - b.at)
            .slice(0, 60)
            .map((e) => [['aw', e.kind, e.item, e.at].join('-'), e]),
        );
        for (const req of pending) {
          if (id !== generation) return;
          // Migrate the old repeating schedules without touching unrelated alerts.
          const legacy =
            req.content.body === 'A gentle nudge from Antwise.' ||
            (req.content.title === 'Antwise' &&
              /^(Good morning|Ready for a 60-second)/.test(req.content.body ?? ''));
          if ((legacy || req.identifier.startsWith('aw-')) && !desired.delete(req.identifier))
            await N.cancelScheduledNotificationAsync(req.identifier);
        }
        if (enabled && s.settings.habitReminders)
          await N.setNotificationCategoryAsync('habit', [
            {
              identifier: 'done',
              buttonTitle: 'Done',
              options: { opensAppToForeground: true, isAuthenticationRequired: true },
            },
            { identifier: 'later', buttonTitle: 'In 10 minutes', options: { opensAppToForeground: true } },
            { identifier: 'skip', buttonTitle: 'Skip today', options: { opensAppToForeground: true } },
          ]);
        for (const [identifier, e] of desired) {
          if (id !== generation) return;
          await N.scheduleNotificationAsync({
            identifier,
            content: {
              title: 'Antwise',
              body: e.body,
              categoryIdentifier: e.kind === 'habit' ? 'habit' : undefined,
              data: { kind: e.kind, key: e.key, item: e.item, snoozedUntil: e.snoozedUntil ?? 0 },
            },
            trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: new Date(e.at), channelId },
          });
        }
        if (id === generation) setIssue(false);
      })
      .catch(() => setIssue(true));
  }, [s.ready, s.settings, s.habits, s.tasks, s.days, s.todayKey, revision, snoozes]);
  return { issue, refresh: () => refresh((n) => n + 1) };
}
