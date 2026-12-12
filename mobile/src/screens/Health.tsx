import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Card, Icon, Label, Pill, T } from '../components/ui';
import { WATER_GOAL, keyToDate } from '../data';
import { useStore } from '../store';
import { Palette, mood, radius, space } from '../theme';
import { Empty } from './Plan';

const fmtDay = (k: string, todayKey: string) =>
  k === todayKey ? 'Today' : keyToDate(k).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

export function HealthScreen({ p, onWrite, onOpenEntry, onInsights, onHistory }: {
  p: Palette; onWrite: () => void; onOpenEntry: (id: string) => void; onInsights: () => void; onHistory: () => void;
}) {
  const { today, setToday, days, journal, todayKey } = useStore();
  const pct = Math.min(1, today.water / WATER_GOAL);
  const keys = Object.keys(days).sort().reverse();
  const moods = keys.filter((k) => days[k].mood != null).slice(0, 4);
  const grat = keys.filter((k) => days[k].gratitude.trim()).slice(0, 4);
  const entries = [...journal].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 3);
  const add = (n: number) => setToday((d) => ({ ...d, water: d.water + n }));

  return (
    <ScrollView contentContainerStyle={{ padding: space.md, paddingTop: space.lg, paddingBottom: 120, gap: space.md }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space.sm }}>
        <View style={{ flex: 1, gap: space.xs }}>
          <T p={p} v="headlineLg">Health</T>
          <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Water, mood, gratitude, and quiet notes</T>
        </View>
        <Pill p={p} icon="insights" label="Insights" onPress={onInsights} />
      </View>

      <Card p={p} style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Icon name="water-drop" size={20} color={p.primary} />
            <T p={p} v="titleMd">Water intake</T>
          </View>
          <T p={p} v="labelLg" color={p.primary}>{`${today.water.toLocaleString()} / ${WATER_GOAL.toLocaleString()} ml`}</T>
        </View>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: p.outlineVariant, overflow: 'hidden' }}>
          <View style={{ width: `${pct * 100}%`, height: 8, backgroundColor: p.primary }} />
        </View>
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          {[250, 500, 150].map((n, i) => (
            <Pressable key={n} accessibilityRole="button" accessibilityLabel={`Add ${n} ml`} onPress={() => add(n)}
              style={{ minHeight: 36, paddingHorizontal: space.md, borderRadius: radius.full, justifyContent: 'center',
                backgroundColor: i === 0 ? p.primaryContainer : p.surfaceContainer }}>
              <T p={p} v="labelMd" color={i === 0 ? p.onPrimaryContainer : p.onSurface}>{`+${n} ml`}</T>
            </Pressable>
          ))}
          {today.water > 0 && (
            <Pressable accessibilityLabel="Undo water" onPress={() => setToday((d) => ({ ...d, water: Math.max(0, d.water - 250) }))}
              style={{ minHeight: 36, paddingHorizontal: space.md, borderRadius: radius.full, justifyContent: 'center' }}>
              <T p={p} v="labelMd" color={p.onSurfaceVariant}>Undo</T>
            </Pressable>
          )}
        </View>
      </Card>

      <Card p={p} style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T p={p} v="titleLg">Mood log</T>
          <Pressable onPress={onHistory}><T p={p} v="labelMd" color={p.primary}>Calendar</T></Pressable>
        </View>
        {moods.length === 0 && <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Log how you feel on Today and it will appear here.</T>}
        {moods.map((k, i) => {
          const m = days[k].mood as number;
          return (
            <View key={k} style={[{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.xs }, i > 0 && { borderTopWidth: 1, borderColor: p.outlineVariant }]}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: p.moodBg[m], alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={mood.icons[m]} size={18} color={mood.colors[m]} />
              </View>
              <View>
                <T p={p} v="bodyLg">{mood.labels[m]}</T>
                <T p={p} v="labelSm" color={p.onSurfaceVariant}>{fmtDay(k, todayKey)}</T>
              </View>
            </View>
          );
        })}
      </Card>

      <Card p={p} style={{ gap: space.sm }}>
        <T p={p} v="titleLg">Gratitude</T>
        {grat.length === 0 && <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Add one line on Today or in the evening wrap-up.</T>}
        {grat.map((k, i) => (
          <View key={k} style={[{ gap: 2, paddingVertical: space.xs }, i > 0 && { borderTopWidth: 1, borderColor: p.outlineVariant }]}>
            <T p={p} v="labelSm" color={p.onSurfaceVariant}>{fmtDay(k, todayKey)}</T>
            <T p={p} v="bodyLg">{days[k].gratitude}</T>
          </View>
        ))}
      </Card>

      <Card p={p} style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T p={p} v="titleLg">Journal</T>
          <Pill p={p} icon="edit" label="Write" onPress={onWrite} />
        </View>
        {entries.length === 0 && <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Private notes that stay on your device. Tap Write to start.</T>}
        {entries.map((e, i) => (
          <Pressable key={e.id} accessibilityRole="button" accessibilityLabel={`Open ${e.title || 'entry'}`} onPress={() => onOpenEntry(e.id)}
            style={[{ gap: 2, paddingVertical: space.sm }, i > 0 && { borderTopWidth: 1, borderColor: p.outlineVariant }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <T p={p} v="titleMd" style={{ flex: 1 }}>{e.title || 'Untitled'}</T>
              <T p={p} v="labelSm" color={p.onSurfaceVariant}>{keyToDate(e.date).toLocaleDateString([], { month: 'short', day: 'numeric' })}</T>
            </View>
            <T p={p} v="bodyMd" color={p.onSurfaceVariant} numberOfLines={2}>{e.body}</T>
          </Pressable>
        ))}
      </Card>
    </ScrollView>
  );
}
