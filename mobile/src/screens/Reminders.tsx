import React, { useEffect, useState } from 'react';
import { AppState, Linking, Platform, ScrollView, Switch, View } from 'react-native';
import { Btn, Card, Chip, Field, Header, Label, Sheet, T } from '../components/ui';
import { reminderDefaults } from '../data';
import { permission } from '../notifications';
import { useStore } from '../store';
import { Palette } from '../theme';

export function Reminders({
  p,
  onBack,
  issue,
  refresh,
}: {
  p: Palette;
  onBack: () => void;
  issue: boolean;
  refresh: () => void;
}) {
  const { settings: s, setSettings } = useStore();
  const r = { ...reminderDefaults, ...s.reminders };
  const [status, setStatus] = useState('');
  const [edit, setEdit] = useState<{ label: string; save: (t: string) => void }>();
  const [draft, setDraft] = useState('');
  const update = (patch: Partial<typeof r>) =>
    setSettings((x) => ({ ...x, reminders: { ...x.reminders, ...patch } }));
  async function check(ask = false) {
    try {
      const next = await permission(ask);
      setStatus(next);
      if (ask && next === 'granted') {
        update({ paused: false });
        refresh();
      }
    } catch {
      setStatus('error');
    }
  }
  useEffect(() => {
    void check();
    const sub = AppState.addEventListener('change', (v) => {
      if (v === 'active') void check();
    });
    return () => sub.remove();
  }, []);
  function toggle(label: string, value: boolean, set: (v: boolean) => void) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 12 }}>
        <T p={p} v="titleMd" style={{ flex: 1 }}>
          {label}
        </T>
        <Switch
          accessibilityLabel={label}
          value={value}
          onValueChange={set}
          trackColor={{ true: p.primary }}
        />
      </View>
    );
  }
  function time(label: string, value: string, save: (t: string) => void) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 8 }}>
        <T p={p} v="bodyMd" style={{ flex: 1 }}>
          {label}
        </T>
        <Chip
          p={p}
          label={value}
          on
          onPress={() => {
            setDraft(value);
            setEdit({ label, save });
          }}
        />
      </View>
    );
  }
  const match = /^(0?[1-9]|1[0-2]):([0-5][0-9])\s*(am|pm)$/i.exec(draft.trim());
  return (
    <View style={{ flex: 1 }}>
      <Header p={p} title="Reminders" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 60 }}>
        <T p={p} v="headlineMd">
          Set your own pace
        </T>
        <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
          Private reminders use your phone’s local time. Habit names and journal entries stay off the lock
          screen.
        </T>
        {Platform.OS === 'web' ? (
          <Label p={p}>Delivery is available on the phone app.</Label>
        ) : status && status !== 'granted' ? (
          <Btn
            p={p}
            label={status === 'denied' ? 'Open phone settings' : 'Enable notifications'}
            onPress={() => (status === 'denied' ? Linking.openSettings() : check(true))}
          />
        ) : null}
        {issue && <Btn p={p} kind="secondary" label="Scheduling failed · Retry" onPress={refresh} />}
        <Card p={p}>
          {toggle('Pause all reminders', r.paused, (paused) => update({ paused }))}
          {toggle('Allow weekends', r.weekends, (weekends) => update({ weekends }))}
        </Card>
        <Card p={p}>
          {toggle('Morning intention', r.morningOn, (morningOn) => update({ morningOn }))}
          {r.morningOn && time('Weekdays', s.morning, (morning) => setSettings((x) => ({ ...x, morning })))}
          {r.morningOn &&
            r.weekends &&
            time('Weekends', r.weekendMorning, (weekendMorning) => update({ weekendMorning }))}
          {toggle('Evening reflection', r.eveningOn, (eveningOn) => update({ eveningOn }))}
          {r.eveningOn && time('Weekdays', s.evening, (evening) => setSettings((x) => ({ ...x, evening })))}
          {r.eveningOn &&
            r.weekends &&
            time('Weekends', r.weekendEvening, (weekendEvening) => update({ weekendEvening }))}
        </Card>
        <Card p={p}>
          {toggle('Timed habits', s.habitReminders, (habitReminders) =>
            setSettings((x) => ({ ...x, habitReminders })),
          )}
          <Label p={p}>Choose times for individual habits in Plan.</Label>
          {toggle('Tasks due today', r.tasks, (tasks) => update({ tasks }))}
          {r.tasks && time('Daily summary', r.taskTime, (taskTime) => update({ taskTime }))}
          {toggle('Water break', r.hydration, (hydration) => update({ hydration }))}
          {r.hydration && time('Once a day', r.waterTime, (waterTime) => update({ waterTime }))}
          {r.weekends && toggle('Weekly reflection', r.weekly, (weekly) => update({ weekly }))}
          {r.weekends && r.weekly && time('Sunday', r.weeklyTime, (weeklyTime) => update({ weeklyTime }))}
        </Card>
        <Card p={p}>
          <Label p={p}>Quiet hours</Label>
          {time('From', r.quietStart, (quietStart) => update({ quietStart }))}
          {time('Until', r.quietEnd, (quietEnd) => update({ quietEnd }))}
          <Label p={p}>
            {r.quietStart === r.quietEnd
              ? 'Quiet hours are off.'
              : 'Reminders during these hours are skipped.'}
          </Label>
        </Card>
      </ScrollView>
      <Sheet p={p} title={edit?.label} visible={!!edit} onClose={() => setEdit(undefined)}>
        <Field p={p} autoFocus value={draft} onChangeText={setDraft} placeholder="8:30 AM" />
        <Label p={p}>Use a time like 8:30 AM or 6:15 PM.</Label>
        <Btn
          p={p}
          label="Save time"
          disabled={!match}
          onPress={() => {
            if (match) edit?.save(Number(match[1]) + ':' + match[2] + ' ' + match[3].toUpperCase());
            setEdit(undefined);
          }}
        />
      </Sheet>
    </View>
  );
}
