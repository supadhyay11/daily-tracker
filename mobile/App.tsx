import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Icon, IconName, T, Sheet, Btn } from './src/components/ui';
import { TodayScreen, MoodRow } from './src/screens/TodayScreen';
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
import {NotificationsScreen} from './src/screens/Notifications';
import { Reminders } from './src/screens/Reminders';
import { useReminders } from './src/notifications';
import { space, usePalette, light } from './src/theme';

type Tab = 'today' | 'plan' | 'health' | 'insights';
type PlanTab = 'tasks' | 'habits' | 'goals' | 'calendar';
type Route =
  | { n: 'tabs' } | { n: 'history' } | { n: 'insights' } | { n: 'wrap' } | { n: 'settings' } | {n:'reminders'} | {n:'notifications'}
  | { n: 'paywall' } | { n: 'signin' } | { n: 'journal'; id: string | null };

const tabs: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'today', label: 'Today', icon: 'today' },
  { id: 'plan', label: 'Plan', icon: 'calendar-today' },
  { id: 'health', label: 'Well-being', icon: 'spa' },
  { id: 'insights', label: 'Insights', icon: 'insights' },
];

function Shell() {
  const s = useStore();
  const cloud = useCloud();
  const p = usePalette(s.theme);
  const [tab, setTab] = useState<Tab>('today');
  const [quick,setQuick]=useState(false);
  const [plan,setPlan]=useState<{tab:PlanTab;create:boolean;seq:number}>({tab:'tasks',create:false,seq:0});
  const goPlan=(tab:PlanTab,create=false)=>{setQuick(false);setPlan(p=>({tab,create,seq:p.seq+1}));setTab('plan')};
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
  if (!s.ready) body = <View style={{ flex: 1, justifyContent:'center',alignItems:'center',gap:12 }}><T p={p} v='headlineLg' color={p.primary}>Antwise</T><T p={p} v='bodyMd'>Loading your day…</T></View>;
  else if (!s.settings.onboarded) body = <Onboarding p={p} onDone={() => { setTab('today'); setStack([{ n: 'tabs' }]); }} />;
  else if (route.n === 'history') body = <HistoryScreen p={p} onBack={pop} onInsights={() => push({ n: 'insights' })} />;
  else if (route.n === 'insights') body = <InsightsScreen p={p} onBack={pop} onUpgrade={() => push({ n: 'paywall' })} />;
  else if (route.n === 'wrap') body = <WrapUp p={p} onClose={pop} />;
  else if (route.n === 'journal') body = <JournalScreen p={p} id={route.id} onBack={pop} />;
  else if (route.n === 'paywall') body = <Paywall p={p} onClose={pop} />;
  else if (route.n === 'signin') body = <SignIn p={p} onSkip={pop} onBack={pop} />;
  else if(route.n==='notifications')body=<NotificationsScreen p={p} onBack={pop} onSettings={()=>push({n:'reminders'})}/>;
  else if (route.n === 'reminders') body = <Reminders p={p} onBack={pop} {...reminders}/>;
  else if (route.n === 'settings')
    body = <SettingsScreen p={p} onHistory={()=>push({n:'history'})} onReminders={()=>push({n:'reminders'})} onBack={pop} onPaywall={() => push({ n: 'paywall' })} onSignIn={() => push({ n: 'signin' })} onDeleted={() => { setTab('today'); setStack([{ n: 'tabs' }]); }} />;
  else
    body = (
      <>
        <View style={{ flex: 1 }}>
          {tab === 'today' && (
            <TodayScreen p={p} onReminders={()=>push({n:'notifications'})}
              onHistory={() => push({ n: 'history' })} onSettings={() => push({ n: 'settings' })}
              onPlan={goPlan} onHealth={()=>setTab('health')} onWrapUp={() => push({ n: 'wrap' })} />
          )}
          {tab === 'plan' && <PlanScreen key={plan.seq} initialTab={plan.tab} openCreate={plan.create} onCreated={()=>setPlan(p=>({...p,create:false}))} p={p} onPaywall={() => push({ n: 'paywall' })} />}
          {tab === 'insights' && <InsightsScreen p={p} onBack={()=>setTab('today')} onPlan={()=>goPlan('tasks',true)} onUpgrade={()=>push({n:'paywall'})}/>}
          {tab === 'health' && (
            <HealthScreen p={p} onWrapUp={()=>push({n:"wrap"})} onWrite={() => push({ n: 'journal', id: null })} onOpenEntry={(id) => push({ n: 'journal', id })}
              onInsights={() => push({ n: 'insights' })} onHistory={() => push({ n: 'history' })} />
          )}
        </View>
        <SafeAreaView edges={['bottom']} style={[styles.tabbar, { backgroundColor: p.surface, borderColor: p.outlineVariant }]}>
          <View style={styles.tabrow}>
            {tabs.map((t) => {
              const on = t.id === tab; const c = on ? p.primary : p.onSurfaceVariant;
              return (
                <React.Fragment key={t.id}>
                {t.id==='health' && <Pressable accessibilityRole="button" accessibilityLabel="Quick add" onPress={()=>setQuick(true)} style={{width:50,height:50,borderRadius:25,backgroundColor:p.primary,alignItems:'center',justifyContent:'center'}}><Icon name="add" size={28} color={p.onPrimary}/></Pressable>}
                <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => t.id==='plan'?goPlan(plan.tab):setTab(t.id)} style={styles.tab}>
                  <Icon name={t.icon} size={22} color={c} /><T p={p} v="labelSm" color={c}>{t.label}</T>
                </Pressable></React.Fragment>
              );
            })}
          </View>
        </SafeAreaView>
        <Sheet p={p} visible={quick} onClose={()=>setQuick(false)} title="Make a little progress">
          <Btn p={p} kind="secondary" label="New task" onPress={()=>goPlan('tasks',true)}/>
          <Btn p={p} kind="secondary" label="New habit" onPress={()=>goPlan('habits',true)}/>
          <Btn p={p} kind="secondary" label="New goal" onPress={()=>goPlan('goals',true)}/>
          <MoodRow p={p}/>
          <Btn p={p} kind="secondary" label="Log 250 ml of water" onPress={()=>{s.setToday(d=>({...d,water:d.water+250}));setQuick(false)}}/>
          <Btn p={p} kind="quiet" label="Write in journal" onPress={()=>{setQuick(false);push({n:'journal',id:null})}}/>
        </Sheet>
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
  const [loaded, fontError] = useFonts({ PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold });
  if (Platform.OS !== 'web' && !loaded && !fontError) return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8F8F5' }}><T p={light} v="headlineMd">Loading Antwise…</T></View>;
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
  tabrow: { flexDirection: 'row', paddingHorizontal: 4, paddingVertical: space.xs, alignItems: 'center' },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 2 },
});
