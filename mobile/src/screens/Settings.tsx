import React, { useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Share, Switch, View } from 'react-native';
import { Btn, Card, Chip, Header, Icon, IconName, Label, Sheet, T } from '../components/ui';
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
  const { settings, setSettings, theme, setTheme } = s;
  const [confirm, setConfirm] = useState(false);

  const exportIt = async () => {
    const data = s.exportData();
    try {
      if (Platform.OS === 'web') {
        const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
        const a = document.createElement('a'); a.href = url; a.download = 'antly-export.json'; a.click();
      } else await Share.share({ message: data, title: 'Antly export' });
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
      <Header p={p} title="Settings" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: space.md, paddingBottom: 60, gap: space.md }}>
        <Card p={p}>
          <Row label="Account" right={<Pressable onPress={onSignIn}><T p={p} v="labelMd" color={p.primary}>Sign in</T></Pressable>} />
          <Div />
          <Row label="Subscription" onPress={onPaywall}
            right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><T p={p} v="labelMd" color={p.primary}>{settings.plus ? 'Antly Plus' : 'Free plan'}</T><Icon name="chevron-right" size={20} color={p.onSurfaceVariant} /></View>} />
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

        <Btn p={p} kind="secondary" label="Sign out" onPress={() => say('Not signed in', 'You are using Antly without an account.')} />

        <Card p={p} tone="low" style={{ gap: space.xs }}>
          <Label p={p}>Preview tools</Label>
          <Btn p={p} kind="quiet" label="Load 5 weeks of sample data" onPress={() => {
            if (!s.habits.length) return say('Add habits first', 'Sample data needs at least one habit. Add some in Plan.');
            s.setDays((d) => ({ ...sampleDays(s.habits), ...d })); say('Done', 'Sample history added. Check History and Insights.');
          }} />
        </Card>
      </ScrollView>

      <Sheet p={p} visible={confirm} onClose={() => setConfirm(false)}>
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="delete-outline" size={22} color="#DC2626" />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <T p={p} v="headlineMd">Delete all your data?</T>
            <T p={p} v="bodyMd" color={p.onSurfaceVariant}>This permanently removes your habits, mood logs, gratitude lines, and journal entries. This cannot be undone.</T>
          </View>
        </View>
        <Card p={p} tone="low" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: space.sm }}>
          <T p={p} v="bodyMd">Want a copy first?</T>
          <Chip p={p} label="Export data" on onPress={exportIt} />
        </Card>
        <Btn p={p} kind="danger" label="Delete everything" onPress={async () => { await s.deleteAll(); setConfirm(false); onDeleted(); }} />
        <Btn p={p} kind="quiet" label="Keep my data" onPress={() => setConfirm(false)} />
      </Sheet>
    </View>
  );
}
