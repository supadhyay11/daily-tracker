import {ActivityCard} from '../components/ActivityCard';
import { Priorities, rank } from '../components/Profile';
import { permission } from '../notifications';
import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, View, Switch } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useCloud } from '../cloud';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Btn, Card, Chip, Icon, Label, T } from '../components/ui';
import { Habit, MORNING_OPTIONS, EVENING_OPTIONS, daysLabel, suggestedHabits, uid } from '../data';
import { useStore } from '../store';
import { Palette, radius, space } from '../theme';

function Dots({ p, step }: { p: Palette; step: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
      {[1, 2, 3, 4, 5].map((n) => <View key={n} style={{ height: 6, width: n === step ? 24 : 6, borderRadius: 3, backgroundColor: n === step ? p.primary : p.outlineVariant }} />)}
    </View>
  );
}

function Art({ p }: { p: Palette }) {
  return (
    <Svg width="100%" height={220} viewBox="0 0 340 220">
      <Rect x={0} y={0} width={340} height={220} rx={24} fill={p.primaryContainer} />
      <Circle cx={250} cy={70} r={52} fill={p.primary} opacity={0.9} />
      <Circle cx={120} cy={140} r={70} fill={p.dark ? '#3A3631' : '#EFEAE2'} />
      <Path d="M30 190 C90 120 150 210 220 150 S310 120 330 160 V220 H30 Z" fill={p.primary} opacity={0.35} />
      <Circle cx={92} cy={96} r={14} fill={p.dark ? '#E0E7FF' : '#FFFFFF'} />
    </Svg>
  );
}

type Step = 'welcome' | 'priorities' | 'habits' | 'times' | 'connect' | 'signin';

export function Onboarding({ p, onDone }: { p: Palette; onDone: () => void }) {
  const { setHabits, setSettings, settings, plus } = useStore();
  const cloud = useCloud();
  const [step, setStep] = useState<Step>('welcome');
  const [picked, setPicked] = useState<string[]>([]);
  const [notify,setNotify]=useState(false);
  const [morning, setMorning] = useState(settings.morning);
  const [evening, setEvening] = useState(settings.evening);

  const finish = () => {
    setHabits(old=>[...old,...suggestedHabits.filter(h=>picked.includes(h.id)&&!old.some(x=>x.name===h.name)).map((h): Habit => ({ ...h, id: uid() }))]);
    setSettings((s) => ({ ...s, onboarded: true, morning, evening, reminders:{paused:!notify,weekendMorning:morning,weekendEvening:evening} }));
    onDone();
  };
  const skip = () => {
    setSettings((s) => ({ ...s, onboarded: true, morning, evening, reminders:{paused:!notify,weekendMorning:morning,weekendEvening:evening} }));
    onDone();
  };

  if (step === 'welcome')
    return (
      <ScrollView contentContainerStyle={{ padding: space.md, paddingTop: space.lg, gap: space.lg, flexGrow: 1 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Dots p={p} step={1} />
          <Pressable onPress={skip} accessibilityRole="button"><T p={p} v="labelLg" color={p.onSurfaceVariant}>Skip</T></Pressable>
        </View>
        <Art p={p} />
        <View style={{ gap: space.sm }}>
          <T p={p} v="labelMd" color={p.primary}>Antwise</T>
          <T p={p} v="headlineLg" style={{ fontSize: 30, lineHeight: 36 }}>Make time for what matters.</T>
          <T p={p} v="bodyLg" color={p.onSurfaceVariant}>Bring tasks, habits, calendar and well-being into one calm rhythm.</T>
        </View>
        <View style={{flexDirection:'row',gap:6,flexWrap:'wrap'}}>{['Daily reset','Gentle habits','Life balance'].map(x=><Chip p={p} key={x} label={x}/>)}</View>
        <View style={{ flex: 1 }} />
        <Btn p={p} label="Get started" onPress={() => setStep('priorities')} />
        {cloud.mode!=='none'&&<Btn p={p} kind="secondary" label="I already have an account" onPress={()=>setStep('signin')}/>}
      </ScrollView>
    );

  if(step==='priorities')return <ScrollView contentContainerStyle={{padding:16,gap:20,flexGrow:1}}>
  <Dots p={p} step={2}/><T p={p} v="headlineLg">What would you like to make more time for?</T><T p={p} v="bodyLg" color={p.onSurfaceVariant}>Choose as many as feel true right now. You can adjust these anytime.</T><Priorities p={p}/><Label p={p}>{settings.priorities?.length??0} priorities selected</Label><View style={{flex:1}}/><Btn p={p} label="Continue" onPress={()=>setStep('habits')}/><Btn p={p} kind="quiet" label="Back" onPress={()=>setStep('welcome')}/></ScrollView>;
  if (step === 'habits')
    return (
      <ScrollView contentContainerStyle={{ padding: space.md, paddingTop: space.lg, gap: space.md, flexGrow: 1 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Dots p={p} step={3} />
          <Pressable onPress={skip} accessibilityRole="button"><T p={p} v="labelLg" color={p.onSurfaceVariant}>Skip</T></Pressable>
        </View>
        <Label p={p}>Step 3 of 5</Label>
        <T p={p} v="headlineLg">Suggested starter habits</T>
        <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Start small. You can adjust weekdays or add your own anytime.</T>

        <Label p={p}>Choose your habits{plus ? "" : " · Up to 5"}</Label>
        {[...suggestedHabits].sort((a,b)=>rank(b.id,settings.priorities)-rank(a.id,settings.priorities)).map((h) => {
          const on = picked.includes(h.id);
          return (
            <Pressable key={h.id} disabled={!plus && !on && picked.length >= 5} style={{opacity: !plus && !on && picked.length >= 5 ? 0.45 : 1}} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={h.name}
              onPress={() => setPicked((ps) => (on ? ps.filter((x) => x !== h.id) : [...ps, h.id]))}>
              <Card p={p} tone={on ? 'primary' : 'surface'} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderColor: on ? p.primary : p.outlineVariant }}>
                <View style={{ gap: 2, flex: 1 }}>
                  <T p={p} v="titleMd" color={on ? p.onPrimaryContainer : p.onSurface}>{h.name}</T>
                  <T p={p} v="bodyMd" color={on ? p.onPrimaryContainer : p.onSurfaceVariant}>{`${h.minutes ? h.minutes + ' min · ' : ''}${daysLabel(h.days)}`}</T>
                </View>
                <Icon name={on ? 'check-circle' : 'radio-button-unchecked'} size={24} color={on ? p.primary : p.outline} />
              </Card>
            </Pressable>
          );
        })}
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Btn p={p} kind="secondary" label="Back" onPress={() => setStep('priorities')} />
          <Btn p={p} label="Continue" onPress={() => setStep('times')} style={{ flex: 1 }} />
        </View>
      </ScrollView>
    );

  if (step === 'times')
    return (
      <ScrollView contentContainerStyle={{ padding: space.md, paddingTop: space.lg, gap: space.md, flexGrow: 1 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Dots p={p} step={4} />
          <Pressable onPress={skip} accessibilityRole="button"><T p={p} v="labelLg" color={p.onSurfaceVariant}>Skip</T></Pressable>
        </View>
        <Label p={p}>Step 4 of 5</Label>
        <T p={p} v="headlineLg">Shape your daily rhythm</T>
        <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Choose your check-in times. You can change these in Profile.</T>
        {Platform.OS!=='web' && <Chip p={p} label={notify?'Reminders on':'Enable reminders'} on={notify} onPress={async()=>{
          if(notify)return setNotify(false);
          const ok=await permission(true).catch(()=>'denied');
          setNotify(ok==='granted');
          if(ok!=='granted')Alert.alert('Reminders off','You can enable notifications later from Profile.');
        }}/>}
        {[{ label: 'Morning check-in', opts: MORNING_OPTIONS, v: morning, set: setMorning, icon: 'wb-sunny' as const },
          { label: 'Evening wrap-up', opts: EVENING_OPTIONS, v: evening, set: setEvening, icon: 'nights-stay' as const }].map((r) => (
          <Card key={r.label} p={p} style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Icon name={r.icon} size={20} color={p.primary} /><T p={p} v="titleMd">{r.label}</T>
              </View>
              <T p={p} v="labelLg" color={p.primary}>{r.v}</T>
            </View>
            <View style={{ flexDirection: 'row', gap: space.xs }}>
              {r.opts.map((o) => <Chip key={o} p={p} label={o} on={r.v === o} onPress={() => r.set(o)} />)}
            </View>
          </Card>
        ))}
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Btn p={p} kind="secondary" label="Back" onPress={() => setStep('habits')} />
          <Btn p={p} label="Continue" onPress={() => setStep('connect')} style={{ flex: 1 }} />
        </View>
      </ScrollView>
    );

  if(step==='connect')return <ScrollView contentContainerStyle={{padding:16,gap:16,flexGrow:1}}>
    <Dots p={p} step={5}/><T p={p} v="headlineLg">Connect your health & calendar</T><T p={p} v="bodyLg" color={p.onSurfaceVariant}>Optional connections help you see your movement and plan around existing events.</T>
    <ActivityCard p={p}/><Card p={p} style={{gap:8}}><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><T p={p} v="titleLg">Device calendars</T><Switch value={settings.calendar} onValueChange={v=>setSettings(x=>({...x,calendar:v}))}/></View><Label p={p}>Read-only · Apple and Google calendars enabled on this device. Permission is requested when the calendar opens.</Label></Card>
    <Label p={p}>Health readings stay on this device. Connections are optional.</Label><View style={{flex:1}}/><Btn p={p} label="Enter Antwise" onPress={()=>cloud.mode==='none'?finish():setStep('signin')}/><Btn p={p} kind="quiet" label="Back" onPress={()=>setStep('times')}/></ScrollView>;
  return <SignIn p={p} onSkip={finish} onBack={() => setStep('welcome')} />;
}

export function SignIn({ p, onSkip, onBack }: { p: Palette; onSkip: () => void; onBack?: () => void }) {
  const cloud = useCloud();
  const soon = (name: string) => {
    const msg = `${name} sign-in is available only in configured phone builds. Your data stays on this device in the web preview.`;
    if (Platform.OS === 'web') window.alert(msg); else Alert.alert('Phone app only', msg);
  };
  const preview = cloud.mode === 'preview';
  const done = async (ok: Promise<boolean>) => { if (await ok) onSkip(); };
  return (
    <ScrollView contentContainerStyle={{ padding: space.md, paddingTop: space.lg, gap: space.md, flexGrow: 1 }}>
      {onBack ? <View style={{ alignItems: 'flex-start' }}><Pressable disabled={cloud.busy} onPress={onBack}><T p={p} v="labelLg" color={p.onSurfaceVariant}>Back</T></Pressable></View> : null}
      <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: p.primaryContainer, alignItems: 'center', justifyContent: 'center', marginTop: space.lg }}>
        <Icon name="sync" size={24} color={p.primary} />
      </View>
      <T p={p} v="headlineLg" style={{ fontSize: 28, lineHeight: 34 }}>Welcome back</T>
      <T p={p} v="bodyLg" color={p.onSurfaceVariant}>Sign in to sync your tasks, habits, goals and journal across devices.</T>
      <View style={{ flex: 1, minHeight: space.lg }} />
      {cloud.busy&&<Card p={p} tone="primary"><T p={p} v="bodyMd">Signing you in securely…</T></Card>}
      {preview ? (
        <>
          <Btn p={p} label="Continue with Apple" onPress={() => soon('Apple')} style={{ backgroundColor: p.dark ? '#F5F2ED' : '#1C1917' }} />
          <Btn p={p} kind="secondary" label="Continue with Google" onPress={() => soon('Google')} />
          <Btn p={p} kind="secondary" label="Continue with Facebook" onPress={() => soon('Facebook')} />
        </>
      ) : (
        <>
          {cloud.appleOk && (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={p.dark ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
              cornerRadius={24}
              style={{ height: 48, width: '100%' }}
              onPress={() => done(cloud.signInApple())}
            />
          )}
          {cloud.facebookOk && <Btn p={p} kind="secondary" label="Continue with Facebook" disabled={cloud.busy} onPress={() => done(cloud.signInFacebook())} />}
          {cloud.googleOk && <Btn p={p} kind="secondary" label="Continue with Google" disabled={cloud.busy} onPress={() => done(cloud.signInGoogle())} />}
        </>
      )}
      {cloud.error ? <T p={p} v="labelMd" color="#DC2626" style={{ textAlign: 'center' }}>{cloud.error}</T> : null}
      <Pressable disabled={cloud.busy} onPress={onSkip} accessibilityRole="button" style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
        <T p={p} v="labelLg" color={p.primary}>Continue without account</T>
      </Pressable>
      <T p={p} v="labelSm" color={p.onSurfaceVariant} style={{ textAlign: 'center' }}>Your entries stay private on your device unless you sign in.</T>
    </ScrollView>
  );
}
