import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Icon, IconName, T } from './src/components/ui';
import { TodayScreen } from './src/screens/TodayScreen';
import { dayKey, useStored } from './src/storage';
import { DayState, Habit, emptyDay, starterHabits } from './src/data';
import { ThemePref, space, usePalette } from './src/theme';

type Tab = 'today' | 'plan' | 'health';
const tabs: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'today', label: 'Today', icon: 'today' },
  { id: 'plan', label: 'Plan', icon: 'checklist' },
  { id: 'health', label: 'Health', icon: 'favorite' },
];

export default function App() {
  const [themePref, setThemePref] = useStored<ThemePref>('theme', 'auto');
  const p = usePalette(themePref);
  const [loaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const [tab, setTab] = useState<Tab>('today');
  const [habits] = useStored<Habit[]>('habits', starterHabits);
  const [days, setDays] = useStored<Record<string, DayState>>('days', {});
  const key = dayKey();
  const day = days[key] ?? emptyDay;
  const setDay = (f: (d: DayState) => DayState) =>
    setDays((all) => ({ ...all, [key]: f(all[key] ?? emptyDay) }));

  if (!loaded) return <View style={{ flex: 1, backgroundColor: p.background }} />;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: p.background }} edges={['top']}>
        <StatusBar style={p.dark ? 'light' : 'dark'} />
        <View style={{ flex: 1 }}>
          {tab === 'today' ? (
            <TodayScreen
              p={p}
              habits={habits}
              day={day}
              setDay={setDay}
              onHistory={() => {}}
              theme={themePref}
              onTheme={() => setThemePref(themePref === 'auto' ? 'light' : themePref === 'light' ? 'dark' : 'auto')}
              onSettings={() => {}}
              onPlan={() => setTab('plan')}
              onWrapUp={() => {}}
            />
          ) : (
            <View style={styles.soon}>
              <T p={p} v="headlineMd">{tab === 'plan' ? 'Plan' : 'Health'}</T>
              <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Coming in the next slice.</T>
            </View>
          )}
        </View>
        <SafeAreaView
          edges={['bottom']}
          style={[styles.tabbar, { backgroundColor: p.surface, borderColor: p.outlineVariant }]}
        >
          <View style={styles.tabrow}>
            {tabs.map((t) => {
              const on = t.id === tab;
              const c = on ? p.primary : p.onSurfaceVariant;
              return (
                <Pressable
                  key={t.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  onPress={() => setTab(t.id)}
                  style={styles.tab}
                >
                  <Icon name={t.icon} size={22} color={c} />
                  <T p={p} v="labelSm" color={c}>{t.label}</T>
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  soon: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm },
  tabbar: { borderTopWidth: StyleSheet.hairlineWidth * 2 },
  tabrow: { flexDirection: 'row', paddingHorizontal: space.md, paddingVertical: space.xs },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 2 },
});
