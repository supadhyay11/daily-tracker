import React, { useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Share, Switch, View } from 'react-native';
import { Btn, Card, Chip, Field, Header, Icon, IconName, Label, Sheet, T } from '../components/ui';
import { dayKey } from '../storage';
import { useCloud } from '../cloud';
import { paywallEnabled } from '../features';
import { EVENING_OPTIONS, MORNING_OPTIONS } from '../data';
import { sampleDays } from '../sample';
import { useStore } from '../store';
import { Palette, ThemePref, space } from '../theme';

const PRIVACY = 'https://supadhyay11.github.io/daily-tracker/privacy.html';
const say = (t: string, m: string) => (Platform.OS === 'web' ? window.alert(`${t}\n\n${m}`) : Alert.alert(t, m));

export function SettingsScreen({ p, onBack, onPaywall, onSignIn, onDeleted }: {
  p: Palette; onBack: () => void; onPaywall: () => void; onSignIn: () => void; onDeleted: () => void;
}) {
  const s = useStore();
  const cloud = useCloud();
  const { settings, setSettings, theme, setTheme } = s;
  const [confirm, setConfirm] = useState(false);
  const [editName, setEditName] = useState(false);
  const [draft, setDraft] = useState('');

  // Quiet summary, no streaks.
  const dayKeys = Object.keys(s.days);
  const used = dayKeys.filter((k) => { const d = s.days[k]; return d.done.length || d.mood != null || d.gratitude.trim() || d.water; }).length;
  const monthPrefix = dayKey().slice(0, 7);
  const monthDone = dayKeys.filter((k) => k.startsWith(monthPrefix)).reduce((n, k) => n + s.days[k].done.length, 0);
  const moods = dayKeys.filter((k) => s.days[k].mood != null).sort().slice(-30).map((k) => (s.days[k].mood as number) + 1);
  const avgMood = moods.length ? (moods.reduce((a, b) => a + b, 0) / moods.length).toFixed(1) : '–';
  const initial = (settings.name.trim()[0] || 'A').toUpperCase();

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
  const cycle = (opts: string[], cur: string) => opts[(opts.indexOf(cur) + 1) % opts.length];

  return (
    <View style={{ flex: 1 }}>
      <Header p={p} title="Profile" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: space.md, paddingBottom: 60, gap: space.md }}>
        <Card p={p} style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.lg }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: p.primaryContainer, alignItems: 'center', justifyContent: 'center' }}>
            <T p={p} v="headlineLg" color={p.onPrimaryContainer} style={{ fontSize: 30 }}>{initial}</T>
          </View>
          <T p={p} v="headlineMd">{settings.name.trim() || 'Add your name'}</T>
          <T p={p} v="bodyMd" color={p.onSurfaceVariant}>{paywallEnabled ? (s.plus ? 'Antwise Plus' : 'Free plan') : 'Antwise'} · {cloud.user ? (cloud.user.email ?? 'Signed in') : 'Not signed in'}</T>
          <Chip p={p} label={settings.name.trim() ? 'Edit name' : 'Add name'} on onPress={() => { setDraft(settings.name); setEditName(true); }} />
        </Card>

        <Card p={p}>
          <Label p={p}>Your rhythm</Label>
          <View style={{ flexDirection: 'row', paddingTop: space.sm }}>
            {[{ v: String(used), l: 'Days logged' }, { v: String(monthDone), l: 'Habits this month' }, { v: avgMood, l: 'Avg mood' }].map((x) => (
              <View key={x.l} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
                <T p={p} v="headlineMd" color={p.primary}>{x.v}</T>
                <T p={p} v="labelSm" color={p.onSurfaceVariant}>{x.l}</T>
              </View>
            ))}
          </View>
        </Card>

        <Card p={p}>
          {cloud.mode !== 'none' && (
            <Row label="Account"
              right={cloud.user
                ? <T p={p} v="labelMd" color={p.onSurfaceVariant}>{cloud.syncing ? 'Syncing…' : 'Synced'}</T>
                : <Pressable onPress={onSignIn}><T p={p} v="labelMd" color={p.primary}>Sign in</T></Pressable>} />
          )}
          {cloud.mode !== 'none' && paywallEnabled && <Div />}
          {paywallEnabled && (
            <Row label="Subscription" onPress={onPaywall}
              right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><T p={p} v="labelMd" color={p.primary}>{s.plus ? 'Antwise Plus' : 'Free plan'}</T><Icon name="chevron-right" size={20} color={p.onSurfaceVariant} /></View>} />
          )}
        </Card>

        <Card p={p}>
          <Label p={p}>Appearance</Label>
          <View style={{ flexDirection: 'row', gap: space.xs, paddingTop: space.sm }}>
            {(['auto', 'light', 'dark'] as ThemePref[]).map((t) => <Chip key={t} p={p} label={t[0].toUpperCase() + t.slice(1)} on={theme === t} onPress={() => setTheme(t)} />)}
          </View>
        </Card>

        <Card p={p}>
          <Label p={p}>Reminders</Label>
          <Row label="Morning check-in" right={<Chip p={p} label={settings.morning} on onPress={() => setSettings((x) => ({ ...x, morning: cycle(MORNING_OPTIONS, x.morning) }))} />} />
          <Div />
          <Row label="Evening wrap-up" right={<Chip p={p} label={settings.evening} on onPress={() => setSettings((x) => ({ ...x, evening: cycle(EVENING_OPTIONS, x.evening) }))} />} />
          <Div />
          <Row label="Per-habit reminders" right={<Switch value={settings.habitReminders} onValueChange={(v) => setSettings((x) => ({ ...x, habitReminders: v }))} trackColor={{ true: p.primary }} />} />
          {Platform.OS === 'web' && <T p={p} v="labelSm" color={p.onSurfaceVariant}>Reminders fire on the phone app, not in the web preview.</T>}
        </Card>

        <Card p={p}>
          <Row label="Phone calendar" right={<Switch value={settings.calendar} onValueChange={(v) => setSettings((x) => ({ ...x, calendar: v }))} trackColor={{ true: p.primary }} />} />
          <T p={p} v="labelSm" color={p.onSurfaceVariant}>Show today's meetings, read-only.</T>
        </Card>

        <Card p={p}>
          <Row label="Export my data" icon="file-download" onPress={exportIt} right={<Icon name="chevron-right" size={20} color={p.onSurfaceVariant} />} />
          <Div />
          <Row label="Privacy policy" icon="policy" onPress={() => Linking.openURL(PRIVACY)} right={<Icon name="chevron-right" size={20} color={p.onSurfaceVariant} />} />
          <Div />
          <Row label="Delete all my data" icon="delete-outline" danger onPress={() => setConfirm(true)} />
        </Card>

        {cloud.user ? <Btn p={p} kind="secondary" label="Sign out" onPress={async () => { await cloud.signOut(); say('Signed out', 'Your data stays on this device. Sign in again to keep syncing.'); }} /> : null}

        <Card p={p} tone="low" style={{ gap: space.xs }}>
          <Label p={p}>Preview tools</Label>
          <Btn p={p} kind="quiet" label="Load 5 weeks of sample data" onPress={() => {
            if (!s.habits.length) return say('Add habits first', 'Sample data needs at least one habit. Add some in Plan.');
            s.setDays((d) => ({ ...sampleDays(s.habits), ...d })); say('Done', 'Sample history added. Check History and Insights.');
          }} />
        </Card>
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
          await s.deleteAll(); setConfirm(false); onDeleted();
        }} />
        <Btn p={p} kind="quiet" label="Keep my data" onPress={() => setConfirm(false)} />
      </Sheet>
    </View>
  );
}
