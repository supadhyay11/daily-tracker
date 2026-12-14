import {ActivityCard} from "../components/ActivityCard";
import React, { useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Share, Switch, View } from 'react-native';
import { Btn, Card, Chip, Field, Header, Icon, IconName, Label, Sheet, T } from '../components/ui';
import { useCloud } from '../cloud';
import { paywallEnabled } from '../features';
import { Avatar, Priorities, Journey, removePhoto } from '../components/Profile';
import { LockSwitch, clearLock } from '../Privacy';
import { sampleDays } from '../sample';
import { useStore } from '../store';
import { Palette, ThemePref, space } from '../theme';

const PRIVACY = 'https://supadhyay11.github.io/daily-tracker/privacy.html';
const say = (t: string, m: string) => (Platform.OS === 'web' ? window.alert(`${t}\n\n${m}`) : Alert.alert(t, m));

export function SettingsScreen({ p, onBack, onPaywall, onReminders, onHistory, onSignIn, onDeleted }: {
  p: Palette; onBack: () => void; onPaywall: () => void; onReminders: () => void; onHistory: () => void; onSignIn: () => void; onDeleted: () => void;
}) {
  const s = useStore();
  const cloud = useCloud();
  const { settings, setSettings, theme, setTheme } = s;
  const [confirm, setConfirm] = useState(false);
  const [editName, setEditName] = useState(false);
  const [draft, setDraft] = useState('');

  const exportIt = async () => {
    const data = s.exportData();
    try {
      if (Platform.OS === 'web') {
        const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
        const a = document.createElement('a'); a.href = url; a.download = 'antwise-export.json'; a.click();
      } else await Share.share({ message: data, title: 'Antwise export' });
    } catch {}
  };

  const Row = ({ label, right, onPress, danger, icon }: { label: string; right?: React.ReactNode; onPress?: () => void; danger?: boolean; icon?: IconName }) => (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={label} onPress={onPress} disabled={!onPress}
      style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flex: 1 }}>
        {icon ? <Icon name={icon} size={20} color={danger ? '#DC2626' : p.onSurfaceVariant} /> : null}
        <T p={p} v="bodyLg" color={danger ? '#DC2626' : p.onSurface}>{label}</T>
      </View>
      {right}
    </Pressable>
  );
  const Div = () => <View style={{ height: 1, backgroundColor: p.outlineVariant }} />;
  return (
    <View style={{ flex: 1 }}>
      <Header p={p} title="Profile & settings" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: space.md, paddingBottom: 60, gap: space.md }}>
        <Card p={p} style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.lg }}>
          <Avatar p={p} />
          <T p={p} v="headlineMd">{settings.name.trim() || 'Add your name'}</T>
          <T p={p} v="bodyMd" color={p.onSurfaceVariant}>{paywallEnabled ? (s.plus ? 'Antwise Plus' : 'Free plan') : 'Plus preview'} · {cloud.user ? (cloud.user.email ?? 'Signed in') : 'Not signed in'}</T>
          <Chip p={p} label={settings.name.trim() ? 'Edit name' : 'Add name'} on onPress={() => { setDraft(settings.name); setEditName(true); }} />
        </Card>

        <Card p={p} tone="primary" style={{gap:8}}><T p={p} v="headlineMd">Antwise Plus</T><T p={p} v="bodyMd">Make every day feel intentional with planning and deeper insights.</T><Btn p={p} label="Explore Plus" onPress={onPaywall}/></Card>
        <Journey p={p} onHistory={onHistory}/>
        <Card p={p}><Priorities p={p}/></Card>
        <Card p={p}>
          <Row label="Daily rhythm & reminders" icon="notifications-none" onPress={onReminders} right={<Icon name="chevron-right" size={22} color={p.primary}/>}/>
          {Platform.OS !== 'web' && <>
            <Div/><Row label="App lock" icon="lock-outline" right={<LockSwitch/>}/>
            <Label p={p}>Unlock with biometrics or your device passcode after leaving Antwise.</Label>
          </>}
        </Card>
        <Card p={p}>
          {cloud.mode !== 'none' && (
            <Row label="Account"
              right={cloud.user
                ? <T p={p} v="labelMd" color={p.onSurfaceVariant}>{cloud.syncError?'Sync pending':cloud.syncing ? 'Syncing…' : 'Signed in'}</T>
                : <Pressable onPress={onSignIn}><T p={p} v="labelMd" color={p.primary}>Sign in</T></Pressable>} />
          )}
          {cloud.user&&cloud.syncError&&<Card p={p} tone="low" style={{gap:8}}><T p={p} v="bodyMd">Cloud sync unavailable. Your changes are saved locally.</T><Btn p={p} kind="secondary" label="Retry sync" onPress={cloud.retrySync}/></Card>}
          {cloud.mode !== 'none' && <Div />}
          <Row label="Subscription" onPress={onPaywall}
              right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><T p={p} v="labelMd" color={p.primary}>{!paywallEnabled ? 'Plus preview' : s.plus ? 'Antwise Plus' : 'Free plan'}</T><Icon name="chevron-right" size={20} color={p.onSurfaceVariant} /></View>} />
        </Card>

        <Card p={p}>
          <Label p={p}>Appearance</Label>
          <View style={{ flexDirection: 'row', gap: space.xs, paddingTop: space.sm }}>
            {(['auto', 'light', 'dark'] as ThemePref[]).map((t) => <Chip key={t} p={p} label={t==="auto"?"System":t[0].toUpperCase() + t.slice(1)} on={theme === t} onPress={() => setTheme(t)} />)}
          </View>
        </Card>

        <Card p={p}>
          <Label p={p}>Health & calendar connections</Label><Row label="Device calendars" right={<Switch value={settings.calendar} onValueChange={(v) => setSettings((x) => ({ ...x, calendar: v }))} trackColor={{ true: p.primary }} />} />
          <T p={p} v="labelSm" color={p.onSurfaceVariant}>{Platform.OS === 'ios' ? 'Shows events from iPhone Calendar, including iCloud and any Google calendars enabled there. Antwise never writes to your calendar.' : 'Shows events from calendars on this device. Read-only.'}</T>
        </Card>

        <ActivityCard p={p}/>
        <Card p={p}>
          <Row label="Export my data" icon="file-download" onPress={exportIt} right={<Icon name="chevron-right" size={20} color={p.onSurfaceVariant} />} />
          <Div />
          <Row label="Privacy policy" icon="policy" onPress={() => Linking.openURL(PRIVACY)} right={<Icon name="chevron-right" size={20} color={p.onSurfaceVariant} />} />
          <Div />
          <Row label="Delete all my data" icon="delete-outline" danger onPress={() => setConfirm(true)} />
        </Card>

        {cloud.user ? <Btn p={p} kind="secondary" label="Sign out" onPress={async () => { await cloud.signOut(); say('Signed out', 'Your data stays on this device. Sign in again to keep syncing.'); }} /> : null}

        {(Platform.OS==="web"||__DEV__)&&<Card p={p} tone="low" style={{ gap: space.xs }}>
          <Label p={p}>Preview tools</Label>
          <Btn p={p} kind="quiet" label="Load 5 weeks of sample data" onPress={() => {
            if (!s.habits.length) return say('Add habits first', 'Sample data needs at least one habit. Add some in Plan.');
            s.setDays((d) => ({ ...sampleDays(s.habits), ...d })); say('Done', 'Sample history added. Check History and Insights.');
          }} />
        </Card>}
      </ScrollView>

      <Sheet p={p} visible={editName} onClose={() => setEditName(false)} title="Your name">
        <Field p={p} value={draft} onChangeText={setDraft} placeholder="Shail" autoFocus />
        <Btn p={p} label="Save" onPress={() => { setSettings((x) => ({ ...x, name: draft.trim() })); setEditName(false); }} />
      </Sheet>

      <Sheet p={p} visible={confirm} onClose={() => setConfirm(false)}>
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="delete-outline" size={22} color="#DC2626" />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <T p={p} v="headlineMd">Delete all your data?</T>
            <T p={p} v="bodyMd" color={p.onSurfaceVariant}>This permanently removes your habits, mood logs, gratitude lines, and journal entries from this device and, if you are signed in, from the cloud along with your account. This cannot be undone.</T>
          </View>
        </View>
        <Card p={p} tone="low" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: space.sm }}>
          <T p={p} v="bodyMd">Want a copy first?</T>
          <Chip p={p} label="Export data" on onPress={exportIt} />
        </Card>
        {cloud.error ? <T p={p} v="labelMd" color="#DC2626">{cloud.error}</T> : null}
        <Btn p={p} kind="danger" label="Delete everything" disabled={cloud.busy} onPress={async () => {
          if (cloud.user && !(await cloud.deleteAccount())) return;
          try { await removePhoto(); await clearLock(); await s.deleteAll(); }
          catch { say('Device cleanup incomplete', 'Please try clearing your local data again.'); return; } setConfirm(false); onDeleted();
        }} />
        <Btn p={p} kind="quiet" label="Keep my data" onPress={() => setConfirm(false)} />
      </Sheet>
    </View>
  );
}
