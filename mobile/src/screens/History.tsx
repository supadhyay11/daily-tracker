import React, { useState } from 'react';
import { ScrollView, View, Pressable } from 'react-native';
import { Card, Header, Icon, Label, Pill, RoundButton, T } from '../components/ui';
import { dayKey } from '../storage';
import { useStore } from '../store';
import { Palette, mood, space } from '../theme';

export function HistoryScreen({ p, onBack, onInsights }: { p: Palette; onBack: () => void; onInsights: () => void }) {
  const { days, habits, journal, settings } = useStore();
  const now = new Date();
  const [cursor, setCursor] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const [sel, setSel] = useState(dayKey());
  const y = cursor.getFullYear(), m = cursor.getMonth();
  const first = new Date(y, m, 1).getDay();
  const count = new Date(y, m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const k = (d: number) => dayKey(new Date(y, m, d));
  const sd = days[sel];
  const done = sd ? habits.filter((h) => sd.done.includes(h.id)) : [];
  const jr = journal.filter((j) => j.date === sel);
  const selDate = (() => { const [a, b, c] = sel.split('-').map(Number); return new Date(a, b - 1, c); })();
  const limited = !settings.plus && (now.getTime() - selDate.getTime()) / 86400000 > 30;

  return (
    <View style={{ flex: 1 }}>
      <Header p={p} title="History" onBack={onBack} right={<Pill p={p} label="Insights" onPress={onInsights} />} />
      <ScrollView contentContainerStyle={{ padding: space.md, paddingBottom: 60, gap: space.md }}>
        <Card p={p} style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <T p={p} v="titleLg">{cursor.toLocaleDateString([], { month: 'long', year: 'numeric' })}</T>
            <View style={{ flexDirection: 'row', gap: space.xs }}>
              <RoundButton p={p} icon="chevron-left" label="Previous month" onPress={() => setCursor(new Date(y, m - 1, 1))} />
              <RoundButton p={p} icon="chevron-right" label="Next month" onPress={() => setCursor(new Date(y, m + 1, 1))} />
            </View>
          </View>
          <View style={{ flexDirection: 'row' }}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((l, i) => (
              <View key={i} style={{ flex: 1, alignItems: 'center' }}><Label p={p}>{l}</Label></View>
            ))}
          </View>
          {Array.from({ length: cells.length / 7 }, (_, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
                if (!d) return <View key={i} style={{ flex: 1, height: 48 }} />;
                const dk = k(d); const md = days[dk]?.mood; const on = dk === sel;
                return (
                  <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${dk}${md != null ? ', mood ' + mood.labels[md] : ''}`}
                    onPress={() => setSel(dk)}
                    style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 12,
                      borderWidth: on ? 1.5 : 0, borderColor: p.primary, backgroundColor: on ? p.primaryContainer : 'transparent' }}>
                    <T p={p} v="labelMd" color={on ? p.onPrimaryContainer : p.onSurface}>{String(d)}</T>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: md != null ? mood.colors[md] : 'transparent' }} />
                  </Pressable>
                );
              })}
            </View>
          ))}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Label p={p}>Rough</Label>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {mood.colors.map((c) => <View key={c} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c }} />)}
            </View>
            <Label p={p}>Great</Label>
          </View>
        </Card>

        <Card p={p} style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <T p={p} v="titleLg">{selDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}</T>
            {sd?.mood != null && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, backgroundColor: p.moodBg[sd.mood] }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: mood.colors[sd.mood] }} />
                <T p={p} v="labelMd" color={mood.colors[sd.mood]}>{mood.labels[sd.mood]}</T>
              </View>
            )}
          </View>
          {limited ? (
            <T p={p} v="bodyMd" color={p.onSurfaceVariant}>History beyond 30 days is part of Antly Plus.</T>
          ) : !sd && jr.length === 0 ? (
            <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Nothing logged for this day.</T>
          ) : (
            <>
              <Row p={p} label={`Completed habits (${done.length}/${habits.length})`} value={done.map((h) => h.name).join(' · ') || 'None'} />
              {sd?.bigThing ? <Row p={p} label="One big thing" value={`${sd.bigThing}${sd.bigDone ? ' · done' : ''}`} /> : null}
              {sd?.gratitude ? <Row p={p} label="Gratitude" value={`"${sd.gratitude}"`} /> : null}
              {jr.map((j) => <Row key={j.id} p={p} label="Journal" value={`${j.title ? j.title + '\n' : ''}${j.body}`} />)}
            </>
          )}
        </Card>
      </ScrollView>
    </View>
  );
}

function Row({ p, label, value }: { p: Palette; label: string; value: string }) {
  return (
    <View style={{ gap: 2, borderTopWidth: 1, borderColor: p.outlineVariant, paddingTop: space.sm }}>
      <Label p={p}>{label}</Label>
      <T p={p} v="bodyMd">{value}</T>
    </View>
  );
}
