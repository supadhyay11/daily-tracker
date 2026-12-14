import React from 'react';
import { Alert, Image, Platform, Pressable, View } from 'react-native';
import * as Picker from 'expo-image-picker';
import * as FS from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dayKey, useStored } from '../storage';
import { useStore } from '../store';
import { Palette } from '../theme';
import { Card, Chip, Label, T } from './ui';

const focus = [
  ['Mental well-being', 'What would help you feel a little lighter?', 's3'],
  ['Physical health', 'Where could a short walk fit today?', 's1'],
  ['Family', 'Who would you like to spend time with?', 's6'],
  ['Personal growth', 'What would you like to learn today?', 's2'],
  ['Career', 'What deserves your full attention?', 's7'],
  ['Friends', 'Who could you connect with today?', 's6'],
  ['Hobbies & creativity','Make space for something you enjoy.', 's2'],
  ['Sleep & recovery','How can you wind down gently?', 's5'],
  ['Financial goals','What small step would give you peace of mind?', 's7'],
  ['Mindfulness', 'When could you take a quiet minute?', 's8'],
];
export function promptFor(values: string[] = []) {
  const choices = focus.filter(([label]) => values.includes(label));
  return choices.length ? choices[new Date().getDate() % choices.length]?.[1] : undefined;
}
export function rank(id: string, values: string[] = []) {
  return Number(focus.some(([label, , habit]) => habit === id && values.includes(label)));
}
export function Priorities({ p }: { p: Palette }) {
  const { settings, setSettings } = useStore();
  const values = settings.priorities ?? [];
  return (
    <View style={{ gap: 10 }}>
      <Label p={p}>What matters to you?</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {focus.map(([label]) => (
          <Chip
            key={label}
            p={p}
            label={label}
            on={values.includes(label)}
            onPress={() =>
              setSettings((s) => ({
                ...s,
                priorities: values.includes(label) ? values.filter((v) => v !== label) : [...values, label],
              }))
            }
          />
        ))}
      </View>
    </View>
  );
}

const path = (name: string) => FS.documentDirectory + name;
export async function removePhoto() {
  if (Platform.OS === 'web') return;
  const name = JSON.parse((await AsyncStorage.getItem('antly:portrait')) ?? 'null');
  if (typeof name === 'string' && /^portrait-\d+\.jpg$/.test(name))
    await FS.deleteAsync(path(name), { idempotent: true });
  await AsyncStorage.removeItem('antly:portrait');
}

export function Avatar({ p, onPress }: { p: Palette; onPress?: () => void }) {
  const { settings } = useStore();
  const [name, setName, ready] = useStored('portrait', '');
  const size = onPress ? 44 : 82;
  async function choose() {
    try {
      const result = await Picker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.6,
      });
      if (result.canceled) return;
      const next = 'portrait-' + Date.now() + '.jpg';
      await FS.copyAsync({ from: result.assets[0].uri, to: path(next) });
      await removePhoto();
      setName(next);
    } catch {
      Alert.alert('Could not save photo', 'Choose another image or check photo access.');
    }
  }
  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <Pressable
        accessibilityLabel={onPress ? 'Profile and settings' : 'Choose profile photo'}
        disabled={!onPress && (!ready || Platform.OS === 'web')}
        onPress={onPress ?? choose}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: p.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {name ? (
          <Image source={{ uri: path(name) }} style={{ width: size, height: size, borderRadius: size / 2 }} />
        ) : (
          <T p={p} v={onPress ? 'titleMd' : 'headlineLg'} color={p.onPrimaryContainer}>
            {(settings.name.trim()[0] || 'A').toUpperCase()}
          </T>
        )}
      </Pressable>
      {!onPress && Platform.OS !== 'web' && (
        <Chip
          p={p}
          label={name ? 'Remove photo' : 'Add photo'}
          on={false}
          onPress={async () => {
            if (!name) return choose();
            try {
              await removePhoto();
              setName('');
            } catch {
              Alert.alert('Could not remove photo');
            }
          }}
        />
      )}
    </View>
  );
}

export function Journey({ p, onHistory }: { p: Palette; onHistory: () => void }) {
  const { days, goals, journal } = useStore();
  const entries = new Set(journal.map((j) => j.date));
  const cells = Array.from({ length: 91 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - 90 + i);
    const key = dayKey(date),
      d = days[key];
    return (
      (d?.done.length ?? 0) +
      Number(d?.mood != null) +
      Number(!!d?.gratitude.trim()) +
      Number(!!d?.water) +
      Number(!!d?.bigDone) +
      Number(entries.has(key))
    );
  });
  const stats = [
    [cells.filter(Boolean).length, 'Active days'],
    [Object.values(days).reduce((n, d) => n + d.done.length, 0), 'Habits logged'],
    [goals.filter((g) => g.target > 0 && g.current >= g.target).length, 'Goals met'],
  ];
  return (
    <Card p={p} style={{ gap: 14 }}>
      <T p={p} v="headlineMd">
        Your journey
      </T>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {stats.map(([value, label], i) => (
          <View key={label} style={{ flex: 1 }}>
            <T p={p} v="headlineMd" color={p.primary}>
              {value}
            </T>
            <Label p={p}>{label}</Label>
            <T p={p} v="labelSm" color={p.onSurfaceVariant}>
              {i ? 'All time' : '13 weeks'}
            </T>
          </View>
        ))}
      </View>
      <View
        style={{ flexDirection: 'row', gap: 4 }}
        accessible
        accessibilityLabel={stats[0][0] + ' active days in the past thirteen weeks'}
      >
        {Array.from({ length: 13 }, (_, i) => (
          <View key={i} style={{ flex: 1, gap: 4 }}>
            {cells.slice(i * 7, i * 7 + 7).map((n, j) => (
              <View
                key={j}
                style={{
                  aspectRatio: 1,
                  borderRadius: 4,
                  backgroundColor: n ? p.primary : p.surfaceLow,
                  opacity: n ? Math.min(1, 0.25 + n * 0.2) : 1,
                }}
              />
            ))}
          </View>
        ))}
      </View>
      <Label p={p}>
        {stats[0][0]
          ? 'Last 13 weeks · Darker days have more entries.'
          : 'Log a habit or check in to light up your first day.'}
      </Label>
      <Chip p={p} label="View history" on onPress={onHistory} />
    </Card>
  );
}
