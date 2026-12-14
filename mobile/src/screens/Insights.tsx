import React,{useState} from 'react';
import {LifeBalance} from './LifeBalance';
import {keyToDate} from '../data';
import { ScrollView, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { Btn, Card, Header, Icon, Label, T } from '../components/ui';
import { dayKey } from '../storage';
import { useStore } from '../store';
import { Palette, mood, space } from '../theme';

const past = (n: number) => {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); out.push(dayKey(d)); }
  return out;
};
const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

export function InsightsScreen({ p, onBack, onUpgrade, onPlan }: { p: Palette; onBack: () => void; onUpgrade: () => void; onPlan?:()=>void }) {
  const { days, habits, plus, tasks } = useStore();
  const [balance,setBalance]=useState(false);
  const k30 = past(30);
  const withMood = k30.filter((k) => days[k]?.mood != null);
  const trend = withMood.map((k) => (days[k].mood as number) + 1);

  // What's working: biggest mood lift on days a habit was done (needs 3+ days each way).
  let best: { name: string; on: number; off: number; nOn: number; nOff: number } | null = null;
  for (const h of habits) {
    const on = withMood.filter((k) => days[k].done.includes(h.id)).map((k) => (days[k].mood as number) + 1);
    const off = withMood.filter((k) => !days[k].done.includes(h.id)).map((k) => (days[k].mood as number) + 1);
    if (on.length >= 3 && off.length >= 3 && avg(on) - avg(off) > 0.2 && (!best || avg(on) - avg(off) > best.on - best.off))
      best = { name: h.name, on: avg(on), off: avg(off), nOn: on.length, nOff: off.length };
  }

  const k21 = past(21);
  const cons = k21.map((k) => {
    const d = days[k], eligible=habits.filter(h=>!h.paused&&h.days.includes(keyToDate(k).getDay())&&!d?.skipped?.includes(h.id)); if (!eligible.length) return 0;
    return eligible.filter(h=>d?.done.includes(h.id)).length / eligible.length;
  });
  const month = k21.length ? Math.round((avg(cons) || 0) * 100) : 0;

  const W = 326, H = 100;
  const pts = trend.map((v, i) => [trend.length === 1 ? W / 2 : (i / (trend.length - 1)) * (W - 16) + 8, H - 10 - ((v - 1) / 4) * (H - 20)]);
  
  if(balance)return <LifeBalance p={p} onBack={()=>setBalance(false)} onPlan={onPlan}/>;
  return (
    <View style={{ flex: 1 }}>
      <Header p={p} title="Insights" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: space.md, paddingBottom: 60, gap: space.md }}>
        <Label p={p}>WEEKLY PATTERNS</Label>
        <Card p={p} tone="primary" style={{gap:10}}><T p={p} v="headlineMd">Priorities vs. time spent</T><T p={p} v="bodyMd">See where your time goes across seven life areas.</T><Btn p={p} label="Explore Life Balance" onPress={()=>setBalance(true)}/></Card>
        <Card p={p} style={{gap:8}}><T p={p} v="titleLg">Your energy & focus rhythm</T><View style={{flexDirection:'row',justifyContent:'space-between'}}>{past(7).map(k=><View key={k} style={{flex:1,alignItems:'center',gap:5}}><View style={{height:64,justifyContent:'flex-end'}}><View style={{height:days[k]?.energy!=null?20+20*days[k].energy!:4,width:18,borderRadius:5,backgroundColor:days[k]?.energy!=null?p.primary:p.outlineVariant}}/></View><Label p={p}>{keyToDate(k).toLocaleDateString(undefined,{weekday:'narrow'})}</Label></View>)}</View><Label p={p}>Energy from Daily Reset · {past(7).filter(k=>days[k]?.bigDone).length} days with focus complete.</Label></Card>
        {!plus && (
          <Card p={p} tone="primary" style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Icon name="lock" size={18} color={p.primary} />
              <T p={p} v="titleMd" color={p.onPrimaryContainer}>Free preview</T>
            </View>
            <T p={p} v="bodyMd" color={p.onPrimaryContainer}>The mood trend is free. "What's working" and the full habit view are part of Antwise Plus.</T>
            <Btn p={p} label="See Antwise Plus" onPress={onUpgrade} />
          </Card>
        )}

        <Card p={p} style={{ gap: space.sm, opacity: plus ? 1 : 0.5 }}>
          <Label p={p}>What's working</Label>
          {!plus ? (
            <T p={p} v="headlineMd">Unlock to see what lifts your mood</T>
          ) : best ? (
            <>
              <T p={p} v="headlineMd">{`On days you did "${best.name}", your mood was higher`}</T>
              <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Averaged across the past 30 days.</T>
              {[{ l: `Did it (${best.nOn} days)`, v: best.on, c: '#16A34A' }, { l: `Didn't (${best.nOff} days)`, v: best.off, c: '#B88E52' }].map((r) => (
                <View key={r.l} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <T p={p} v="labelMd">{r.l}</T><T p={p} v="labelMd">{`${r.v.toFixed(1)} / 5`}</T>
                  </View>
                  <View style={{ height: 8, borderRadius: 4, backgroundColor: p.outlineVariant, overflow: 'hidden' }}>
                    <View style={{ width: `${(r.v / 5) * 100}%`, height: 8, backgroundColor: r.c }} />
                  </View>
                </View>
              ))}
            </>
          ) : (
            <T p={p} v="bodyLg" color={p.onSurfaceVariant}>
              Keep logging your mood and habits. A comparison needs at least three check-ins with and three without the habit. Patterns are associations, not causes.
            </T>
          )}
        </Card>

        <Card p={p} style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T p={p} v="titleMd">Mood trend · 30 days</T>
            <T p={p} v="labelMd" color={p.onSurfaceVariant}>{trend.length ? `Avg ${avg(trend).toFixed(1)}` : ''}</T>
          </View>
          {trend.length < 2 ? (
            <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Log your mood on at least two days to see a trend.</T>
          ) : (
            <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
              <Polyline points={pts.map((q) => q.join(',')).join(' ')} fill="none" stroke={p.primary} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
              {pts.map((q, i) => <Circle key={i} cx={q[0]} cy={q[1]} r={4} fill={mood.colors[trend[i] - 1]} />)}
            </Svg>
          )}
        </Card>

        <Card p={p} style={{ gap: space.sm, opacity: plus ? 1 : 0.5 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T p={p} v="titleMd">Habit consistency</T>
            <T p={p} v="labelMd" color={p.primary}>{plus ? `${month}% last 3 weeks` : 'Plus'}</T>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {cons.map((c, i) => (
              <View key={i} style={{ width: (326 - 36) / 7 - 0.5, height: 28, borderRadius: 6, backgroundColor: plus && c > 0 ? p.primary : p.outlineVariant, opacity: plus && c > 0 ? 0.25 + c * 0.75 : 1 }} />
            ))}
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}
