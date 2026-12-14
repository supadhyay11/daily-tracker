import { Priorities, rank } from '../components/Profile';
import { permission } from '../notifications';
import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, View } from 'react-native';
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
      {[1, 2, 3].map((n) => <View key={n} style={{ height: 6, width: n === step ? 24 : 6, borderRadius: 3, backgroundColor: n === step ? p.primary : p.outlineVariant }} />)}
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

type Step = 'welcome' | 'habits' | 'times' | 'signin';

export function Onboarding({ p, onDone }: { p: Palette; onDone: () => void }) {
  const { setHabits, setSettings, settings, plus } = useStore();
  const cloud = useCloud();
  const [step, setStep] = useState<Step>('welcome');
  const [picked, setPicked] = useState<string[]>([]);
  const [notify,setNotify]=useState(false);
  const [morning, setMorning] = useState(settings.morning);
  const [evening, setEvening] = useState(settings.evening);

  const finish = () => {
    setHabits(suggestedHabits.filter((h) => picked.includes(h.id)).map((h): Habit => ({ ...h, id: uid() })));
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
          <T p={p} v="headlineLg" style={{ fontSize: 30, lineHeight: 36 }}>Small steps. Better days.</T>
          <T p={p} v="bodyLg" color={p.onSurfaceVariant}>Habits, one big task, mood, and gratitude in a quiet space. No streaks, no noise, just a gentle rhythm.</T>
        </View>
        <View style={{ flex: 1 }} />
        <Btn p={p} label="Get started" onPress={() => setStep('habits')} />
      </ScrollView>
    );

  if (step === 'habits')
    return (
      <ScrollView contentContainerStyle={{ padding: space.md, paddingTop: space.lg, gap: space.md, flexGrow: 1 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Dots p={p} step={2} />
          <Pressable onPress={skip} accessibilityRole="button"><T p={p} v="labelLg" color={p.onSurfaceVariant}>Skip</T></Pressable>
        </View>
        <Label p={p}>Step 2 of 3</Label>
        <T p={p} v="headlineLg">Build your routine</T>
        <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Start small. You can adjust weekdays or add your own anytime.</T>
        <Priorities p={p}/>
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
          <Btn p={p} kind="secondary" label="Back" onPress={() => setStep('welcome')} />
          <Btn p={p} label="Continue" onPress={() => setStep('times')} style={{ flex: 1 }} />
        </View>
      </ScrollView>
    );

  if (step === 'times')
    return (
      <ScrollView contentContainerStyle={{ padding: space.md, paddingTop: space.lg, gap: space.md, flexGrow: 1 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Dots p={p} step={3} />
          <Pressable onPress={skip} accessibilityRole="button"><T p={p} v="labelLg" color={p.onSurfaceVariant}>Skip</T></Pressable>
        </View>
        <Label p={p}>Step 3 of 3</Label>
        <T p={p} v="headlineLg">Find your daily rhythm</T>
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
          <Btn p={p} label="Make today mine" onPress={() => (cloud.mode === 'none' ? finish() : setStep('signin'))} style={{ flex: 1 }} />
        </View>
      </ScrollView>
    );

  return <SignIn p={p} onSkip={finish} onBack={() => setStep('times')} />;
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
      <T p={p} v="headlineLg" style={{ fontSize: 28, lineHeight: 34 }}>Keep your days in sync</T>
      <T p={p} v="bodyLg" color={p.onSurfaceVariant}>Sign in to back up your habits, mood log, and gratitude notes across devices.</T>
      <View style={{ flex: 1, minHeight: space.lg }} />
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
