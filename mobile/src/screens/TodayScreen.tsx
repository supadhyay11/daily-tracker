import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Card, Icon, ProgressRing, RoundButton, T } from '../components/ui';
import { fmtTime, useTodayMeetings } from '../calendar';
import { DayState, Habit, WATER_GOAL } from '../data';
import { Palette, ThemePref, font, mood, radius, space, type } from '../theme';

type Props = {
  p: Palette;
  habits: Habit[];
  day: DayState;
  setDay: (f: (d: DayState) => DayState) => void;
  theme: ThemePref;
  onTheme: () => void;
  onHistory: () => void;
  onSettings: () => void;
  onPlan: () => void;
  onWrapUp: () => void;
  showCalendar?: boolean;
  name?: string;
};

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

export function TodayScreen({ p, habits, day, setDay, theme, onTheme, onHistory, onSettings, onPlan, onWrapUp, showCalendar = true, name }: Props) {
  const today = new Date();
  const dow = today.getDay();
  const todays = useMemo(() => habits.filter((h) => h.days.includes(dow)), [habits, dow]);
  const doneCount = todays.filter((h) => day.done.includes(h.id)).length;
  const { meetings } = useTodayMeetings(showCalendar);
  const nowMs = Date.now();
  const nextIdx = meetings.findIndex((m) => m.start.getTime() >= nowMs);
  const allDone = todays.length > 0 && doneCount === todays.length && day.bigDone;
  const empty = todays.length === 0 && !day.bigThing;

  const toggle = (id: string) =>
    setDay((d) => ({ ...d, done: d.done.includes(id) ? d.done.filter((x) => x !== id) : [...d.done, id] }));

  const dateLabel = today.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <ScrollView
      contentContainerStyle={{ padding: space.md, paddingTop: space.lg, paddingBottom: 120, gap: space.md }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <View style={{ flex: 1, gap: space.xs }}>
          <T p={p} v="labelMd" color={p.onSurfaceVariant}>{dateLabel}</T>
          <T p={p} v="headlineLg">{name ? `${greeting()}, ${name}` : greeting()}</T>
        </View>
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          <RoundButton
            p={p}
            icon={theme === 'auto' ? 'contrast' : theme === 'light' ? 'light-mode' : 'dark-mode'}
            label={`Theme: ${theme}. Tap to change`}
            onPress={onTheme}
          />
          <RoundButton p={p} icon="calendar-today" label="History" onPress={onHistory} />
          <RoundButton p={p} icon="person" label="Profile" onPress={onSettings} />
        </View>
      </View>

      {showCalendar && meetings.length > 0 && (
        <Card p={p} tone="low" style={{ gap: space.xs, padding: space.sm }}>
          <View style={styles.rowBetween}>
            <T p={p} v="labelMd" color={p.onSurfaceVariant} style={{ paddingHorizontal: space.xs }}>
              Calendar · Read-only
            </T>
            <Icon name="event" size={16} color={p.onSurfaceVariant} />
          </View>
          <View style={{ flexDirection: 'row', gap: space.xs }}>
            {meetings.slice(0, 3).map((m, i) => (
              <View
                key={m.id}
                style={[styles.meeting, { backgroundColor: p.surface, borderColor: p.outlineVariant }]}
              >
                <T p={p} v="labelSm" color={i === nextIdx ? p.primary : p.onSurfaceVariant}>
                  {fmtTime(m.start)}
                </T>
                <T p={p} v="labelMd" numberOfLines={1}>{m.title}</T>
              </View>
            ))}
          </View>
        </Card>
      )}

      {empty ? (
        <Card p={p} style={{ alignItems: 'center', gap: space.md, padding: space.lg }}>
          <View style={[styles.sun, { backgroundColor: p.primaryContainer }]}>
            <Icon name="wb-sunny" size={28} color={p.primary} />
          </View>
          <T p={p} v="headlineMd">A quiet slate for today</T>
          <T p={p} v="bodyMd" color={p.onSurfaceVariant} style={{ textAlign: 'center' }}>
            No habits or big task scheduled yet. Add one small intention to begin.
          </T>
          <Pressable onPress={onPlan} style={[styles.pill, { backgroundColor: p.primary }]}>
            <T p={p} v="labelLg" color={p.onPrimary}>Plan your day</T>
          </Pressable>
        </Card>
      ) : (
        <>
          {allDone && (
            <Card p={p} tone="primary" style={{ alignItems: 'center', gap: space.sm, padding: space.lg }}>
              <Icon name="check-circle" size={28} color={p.primary} />
              <T p={p} v="headlineMd" color={p.onPrimaryContainer}>That's a wrap for today</T>
              <T p={p} v="bodyMd" color={p.onPrimaryContainer} style={{ textAlign: 'center' }}>
                {`You finished your big thing and checked off ${doneCount} of ${todays.length} habits.`}
              </T>
            </Card>
          )}

          <Pressable onPress={() => setDay((d) => ({ ...d, bigDone: !d.bigDone }))}>
            <Card p={p} tone="primary" style={styles.big}>
              <View style={{ flex: 1, gap: space.xs }}>
                <T p={p} v="labelMd" color={p.primary}>Your one big thing</T>
                <TextInput
                  value={day.bigThing}
                  onChangeText={(t) => setDay((d) => ({ ...d, bigThing: t }))}
                  placeholder="What matters most today?"
                  placeholderTextColor={p.onSurfaceVariant}
                  style={[
                    type.titleLg,
                    {
                      color: p.onPrimaryContainer,
                      padding: 0,
                      textDecorationLine: day.bigDone ? 'line-through' : 'none',
                      outlineStyle: 'none',
                    } as object,
                  ]}
                />
              </View>
              <Icon
                name={day.bigDone ? 'check-circle' : 'radio-button-unchecked'}
                size={26}
                color={p.primary}
              />
            </Card>
          </Pressable>

          <Card p={p} style={{ gap: space.sm }}>
            <View style={[styles.rowBetween, styles.divider, { borderColor: p.outlineVariant }]}>
              <View>
                <T p={p} v="titleLg">Today's habits</T>
                <T p={p} v="bodyMd" color={p.onSurfaceVariant}>{`${doneCount} of ${todays.length} done`}</T>
              </View>
              <ProgressRing p={p} value={todays.length ? doneCount / todays.length : 0} />
            </View>
            {todays.map((h, i) => {
              const done = day.done.includes(h.id);
              return (
                <Pressable
                  key={h.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: done }}
                  onPress={() => toggle(h.id)}
                  style={[
                    styles.habit,
                    i > 0 && { borderTopWidth: StyleSheet.hairlineWidth * 2, borderColor: p.outlineVariant },
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flex: 1 }}>
                    <Icon
                      name={done ? 'check-circle' : 'radio-button-unchecked'}
                      size={22}
                      color={done ? p.primary : p.outline}
                    />
                    <T
                      p={p}
                      v="bodyLg"
                      color={done ? p.onSurfaceVariant : p.onSurface}
                      style={{ textDecorationLine: done ? 'line-through' : 'none', flexShrink: 1 }}
                    >
                      {h.name}
                    </T>
                  </View>
                  <T p={p} v="labelMd" color={p.onSurfaceVariant}>
                    {h.minutes ? `${h.minutes} min` : (h.time ?? '')}
                  </T>
                </Pressable>
              );
            })}
          </Card>

          <Card p={p} style={{ gap: space.sm }}>
            <View style={styles.rowBetween}>
              <T p={p} v="titleMd">How are you feeling?</T>
              <Pressable onPress={onHistory}>
                <T p={p} v="labelMd" color={p.primary}>Insights</T>
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: space.xs }}>
              {mood.icons.map((ic, i) => {
                const on = day.mood === i;
                return (
                  <Pressable
                    key={ic}
                    accessibilityLabel={`Mood ${i + 1}: ${mood.labels[i]}`}
                    accessibilityState={{ selected: on }}
                    onPress={() => setDay((d) => ({ ...d, mood: on ? undefined : i }))}
                    style={[
                      styles.mood,
                      {
                        backgroundColor: p.moodBg[i],
                        borderColor: on ? mood.colors[i] : 'transparent',
                        borderWidth: on ? 2 : 1,
                      },
                    ]}
                  >
                    <Icon name={ic} size={26} color={mood.colors[i]} />
                  </Pressable>
                );
              })}
            </View>
          </Card>

          <Card p={p} style={{ gap: space.xs }}>
            <T p={p} v="titleMd">One line of gratitude</T>
            <TextInput
              value={day.gratitude}
              onChangeText={(t) => setDay((d) => ({ ...d, gratitude: t }))}
              placeholder="Something small that felt good today..."
              placeholderTextColor={p.onSurfaceVariant}
              style={[
                type.bodyMd,
                styles.input,
                { color: p.onSurface, backgroundColor: p.surfaceLow, borderColor: p.outlineVariant },
              ]}
            />
          </Card>

          <Card p={p} style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <View style={[styles.drop, { backgroundColor: p.primaryContainer }]}>
                <Icon name="water-drop" size={20} color={p.primary} />
              </View>
              <View>
                <T p={p} v="titleMd">Water</T>
                <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
                  {`${day.water.toLocaleString()} / ${WATER_GOAL.toLocaleString()} ml`}
                </T>
              </View>
            </View>
            <Pressable
              onPress={() => setDay((d) => ({ ...d, water: d.water + 250 }))}
              style={[styles.pill, { backgroundColor: p.primaryContainer }]}
            >
              <T p={p} v="labelMd" color={p.onPrimaryContainer}>+250 ml</T>
            </Pressable>
          </Card>

          <Card p={p} tone="low" style={{ ...styles.rowBetween, paddingVertical: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexShrink: 1 }}>
              <Icon name="auto-awesome" size={18} color={p.primary} />
              <T p={p} v="bodyMd" color={p.onSurfaceVariant} numberOfLines={1} style={{ flexShrink: 1 }}>
                {`Done today: ${doneCount} habits · ${day.gratitude.trim() ? 1 : 0} gratitude`}
              </T>
            </View>
            <Pressable onPress={onWrapUp}>
              <T p={p} v="labelMd" color={p.primary}>Wrap up</T>
            </Pressable>
          </Card>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  divider: { paddingBottom: space.xs, borderBottomWidth: StyleSheet.hairlineWidth * 2 },
  meeting: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.md,
    padding: space.sm,
  },
  big: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  habit: {
    minHeight: 48,
    paddingVertical: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  mood: { flex: 1, minHeight: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  input: {
    minHeight: 44,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    fontFamily: font.regular,
  },
  drop: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  pill: {
    minHeight: 44,
    paddingHorizontal: space.md,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sun: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
});
