import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Icon, IconName, T } from './src/components/ui';
import { TodayScreen } from './src/screens/TodayScreen';
import { PlanScreen } from './src/screens/Plan';
import { HealthScreen } from './src/screens/Health';
import { HistoryScreen } from './src/screens/History';
import { InsightsScreen } from './src/screens/Insights';
import { WrapUp } from './src/screens/WrapUp';
import { JournalScreen } from './src/screens/Journal';
import { SettingsScreen } from './src/screens/Settings';
import { Paywall } from './src/screens/Paywall';
import { Onboarding, SignIn } from './src/screens/Onboarding';
import { StoreProvider, useStore } from './src/store';
import { CloudProvider, useCloud } from './src/cloud';
import { initPurchases, onPlusChange, purchasesConfigured } from './src/purchases';
import { Privacy } from './src/Privacy';
import { Reminders } from './src/screens/Reminders';
import { useReminders } from './src/notifications';
import { space, usePalette } from './src/theme';

type Tab = 'today' | 'plan' | 'health';
type Route =
  | { n: 'tabs' } | { n: 'history' } | { n: 'insights' } | { n: 'wrap' } | { n: 'settings' } | {n:'reminders'}
  | { n: 'paywall' } | { n: 'signin' } | { n: 'journal'; id: string | null };

const tabs: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'today', label: 'Today', icon: 'today' },
  { id: 'plan', label: 'Plan', icon: 'calendar-today' },
  { id: 'health', label: 'You', icon: 'favorite' },
];

function Shell() {
  const s = useStore();
  const cloud = useCloud();
  const p = usePalette(s.theme);
  const [tab, setTab] = useState<Tab>('today');
  const [stack, setStack] = useState<Route[]>([{ n: 'tabs' }]);
  const route = stack[stack.length - 1];
  const push = (r: Route) => setStack((st) => [...st, r]);
  const pop = () => setStack((st) => (st.length > 1 ? st.slice(0, -1) : st));

  const reminders = useReminders(kind=>{
    setTab(kind==='water'?'health':kind==='tasks'?'plan':'today');
    const routes:Route[]=[{n:'tabs'}];
    if(kind==='evening') routes.push({n:'wrap'});
    if(kind==='week') routes.push({n:'insights'});
    setStack(routes);
  });

  // Purchases follow the signed-in account; the entitlement keeps this device's Plus flag current.
  useEffect(() => { initPurchases(cloud.user?.uid ?? null); }, [cloud.user?.uid]);
  useEffect(() => {
    if (!purchasesConfigured) return;
    return onPlusChange((plus) => s.setSettings((x) => (x.plus === plus ? x : { ...x, plus })));
  }, []);

  let body: React.ReactNode;
  if (!s.ready) body = <View style={{ flex: 1 }} />;
  else if (!s.settings.onboarded) body = <Onboarding p={p} onDone={() => { setTab('today'); setStack([{ n: 'tabs' }]); }} />;
  else if (route.n === 'history') body = <HistoryScreen p={p} onBack={pop} onInsights={() => push({ n: 'insights' })} />;
  else if (route.n === 'insights') body = <InsightsScreen p={p} onBack={pop} onUpgrade={() => push({ n: 'paywall' })} />;
  else if (route.n === 'wrap') body = <WrapUp p={p} onClose={pop} />;
  else if (route.n === 'journal') body = <JournalScreen p={p} id={route.id} onBack={pop} />;
  else if (route.n === 'paywall') body = <Paywall p={p} onClose={pop} />;
  else if (route.n === 'signin') body = <SignIn p={p} onSkip={pop} onBack={pop} />;
  else if (route.n === 'reminders') body = <Reminders p={p} onBack={pop} {...reminders}/>;
  else if (route.n === 'settings')
    body = <SettingsScreen p={p} onHistory={()=>push({n:'history'})} onReminders={()=>push({n:'reminders'})} onBack={pop} onPaywall={() => push({ n: 'paywall' })} onSignIn={() => push({ n: 'signin' })} onDeleted={() => { setTab('today'); setStack([{ n: 'tabs' }]); }} />;
  else
    body = (
      <>
        <View style={{ flex: 1 }}>
          {tab === 'today' && (
            <TodayScreen p={p} onReminders={()=>push({n:'reminders'})} habits={s.habits} day={s.today} setDay={s.setToday} theme={s.theme}
              onTheme={() => s.setTheme(s.theme === 'auto' ? 'light' : s.theme === 'light' ? 'dark' : 'auto')}
              onHistory={() => push({ n: 'history' })} onSettings={() => push({ n: 'settings' })}
              onPlan={() => setTab('plan')} onWrapUp={() => push({ n: 'wrap' })} showCalendar={s.settings.calendar} name={s.settings.name} />
          )}
          {tab === 'plan' && <PlanScreen p={p} onPaywall={() => push({ n: 'paywall' })} />}
          {tab === 'health' && (
            <HealthScreen p={p} onWrite={() => push({ n: 'journal', id: null })} onOpenEntry={(id) => push({ n: 'journal', id })}
              onInsights={() => push({ n: 'insights' })} onHistory={() => push({ n: 'history' })} />
          )}
        </View>
        <SafeAreaView edges={['bottom']} style={[styles.tabbar, { backgroundColor: p.surface, borderColor: p.outlineVariant }]}>
          <View style={styles.tabrow}>
            {tabs.map((t) => {
              const on = t.id === tab; const c = on ? p.primary : p.onSurfaceVariant;
              return (
                <Pressable key={t.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setTab(t.id)} style={styles.tab}>
                  <Icon name={t.icon} size={22} color={c} /><T p={p} v="labelSm" color={c}>{t.label}</T>
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      </>
    );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.background }} edges={['top']}>
      <StatusBar style={p.dark ? 'light' : 'dark'} />
      {body}
    </SafeAreaView>
  );
}

// Web only: on wide screens show the app in a centered phone-sized frame.
function PhoneFrame({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  if (Platform.OS !== 'web' || width < 600) return <>{children}</>;
  const h = Math.min(height - 48, 844);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1a1a22' }}>
      <View style={{ width: 390, height: h, borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: '#33333f', backgroundColor: '#000', transform: [{ translateX: 0 }] }}>
        {children}
      </View>
    </View>
  );
}

export default function App() {
  const [loaded] = useFonts({ PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold });
  if (!loaded) return <View style={{ flex: 1 }} />;
  return (
    <PhoneFrame>
      <SafeAreaProvider>
        <StoreProvider>
          <CloudProvider>
            <Privacy><Shell /></Privacy>
          </CloudProvider>
        </StoreProvider>
      </SafeAreaProvider>
    </PhoneFrame>
  );
}

const styles = StyleSheet.create({
  tabbar: { borderTopWidth: StyleSheet.hairlineWidth * 2 },
  tabrow: { flexDirection: 'row', paddingHorizontal: space.md, paddingVertical: space.xs },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 2 },
});
