import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, View } from 'react-native';
import { Btn, Card, Header, Icon, Label, T } from '../components/ui';
import { useStore } from '../store';
import { Palette, space } from '../theme';

type Plan = 'annual' | 'monthly' | 'lifetime';

export function Paywall({ p, onClose }: { p: Palette; onClose: () => void }) {
  const { settings, setSettings } = useStore();
  const [plan, setPlan] = useState<Plan>('annual');
  const perks = ['Unlimited habits & goals', 'Full Insights & mood correlations', 'Complete history beyond 30 days'];
  const buy = () => {
    // Real purchases arrive with RevenueCat. This switches Plus on locally so the unlocked screens can be previewed.
    setSettings((s) => ({ ...s, plus: true }));
    const m = 'Preview only: no charge was made. Real purchases are connected before launch.';
    if (Platform.OS === 'web') window.alert(m); else Alert.alert('Antly Plus (preview)', m);
    onClose();
  };
  const Opt = ({ id, title, sub, price, badge }: { id: Plan; title: string; sub: string; price: string; badge?: string }) => {
    const on = plan === id;
    return (
      <Pressable accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${title} ${price}`} onPress={() => setPlan(id)}>
        <Card p={p} tone={on ? 'primary' : 'surface'} style={{ borderColor: on ? p.primary : p.outlineVariant, borderWidth: on ? 2 : 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ gap: 2, flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <T p={p} v="titleLg" color={on ? p.onPrimaryContainer : p.onSurface}>{title}</T>
              {badge ? <View style={{ backgroundColor: p.primary, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 }}><T p={p} v="labelSm" color={p.onPrimary}>{badge}</T></View> : null}
            </View>
            <T p={p} v="bodyMd" color={on ? p.onPrimaryContainer : p.onSurfaceVariant}>{sub}</T>
          </View>
          <T p={p} v="titleLg" color={on ? p.onPrimaryContainer : p.onSurface}>{price}</T>
        </Card>
      </Pressable>
    );
  };
  return (
    <View style={{ flex: 1 }}>
      <Header p={p} onBack={onClose} backIcon="close" title="Antly Plus" />
      <ScrollView contentContainerStyle={{ padding: space.md, paddingBottom: 40, gap: space.md }}>
        <T p={p} v="headlineLg" style={{ fontSize: 28, lineHeight: 34 }}>A calmer view of your patterns</T>
        <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Support an independent app with zero ads and full privacy.</T>
        <Card p={p} style={{ gap: space.sm }}>
          {perks.map((x) => (
            <View key={x} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Icon name="check-circle" size={20} color={p.primary} /><T p={p} v="bodyMd">{x}</T>
            </View>
          ))}
        </Card>
        <Opt id="annual" title="Annual" badge="7-day free trial" sub="$2.50 / month, billed yearly" price="$29.99/yr" />
        <Opt id="monthly" title="Monthly" sub="Flexible month-to-month" price="$3.99/mo" />
        <Opt id="lifetime" title="Lifetime" sub="Pay once, yours forever" price="$59.99" />
        <Btn p={p} label={settings.plus ? 'You have Antly Plus (preview)' : plan === 'annual' ? 'Start 7-day free trial' : 'Continue'} onPress={buy} disabled={settings.plus} />
        <T p={p} v="labelMd" color={p.onSurfaceVariant} style={{ textAlign: 'center' }}>Cancel anytime · No charge today</T>
        <Pressable onPress={() => {}} style={{ alignItems: 'center', minHeight: 44, justifyContent: 'center' }}><T p={p} v="labelMd" color={p.primary}>Restore purchases</T></Pressable>
        {settings.plus ? <Btn p={p} kind="quiet" label="Turn off Plus preview" onPress={() => setSettings((s) => ({ ...s, plus: false }))} /> : null}
      </ScrollView>
    </View>
  );
}
