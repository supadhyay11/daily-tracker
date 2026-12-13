import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Habit, Settings, parseTime } from './data';

// Local reminders scheduled on the phone, so they fire with the app closed.
// Not available in the web preview. Untested on a physical device so far.
export async function scheduleReminders(settings: Settings, habits: Habit[]) {
  if (Platform.OS === 'web') return;
  try {
    const perm = await Notifications.getPermissionsAsync();
    if (perm.status !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      if (req.status !== 'granted') return;
    }
    await Notifications.cancelAllScheduledNotificationsAsync();
    const daily = async (time: string, title: string, body: string) => {
      const t = parseTime(time);
      if (!t) return;
      await Notifications.scheduleNotificationAsync({
        content: { title, body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: t.h, minute: t.m },
      });
    };
    await daily(settings.morning, 'Antwise', 'Good morning. Pick your one big thing for today.');
    await daily(settings.evening, 'Antwise', 'Ready for a 60-second wrap-up? Log today\'s mood and one gratitude line.');
    if (settings.habitReminders) {
      for (const h of habits) {
        const t = h.time ? parseTime(h.time) : null;
        if (!t) continue;
        // One notification per chosen weekday. Expo weekdays: 1 = Sunday ... 7 = Saturday.
        for (const d of h.days) {
          await Notifications.scheduleNotificationAsync({
            content: { title: h.name, body: 'A gentle nudge from Antwise.' },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: d + 1, hour: t.h, minute: t.m },
          });
        }
      }
    }
  } catch {
    // Reminders are optional; never break the app over them.
  }
}
