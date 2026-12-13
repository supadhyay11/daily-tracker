import React, { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, View } from 'react-native';
import { Btn, Card, Header, Icon, Label, T } from '../components/ui';
import { useStore } from '../store';
import { Plan, buyPlan, loadPlans, purchasesConfigured, restorePurchases } from '../purchases';
import { Palette, space } from '../theme';

type PlanId = 'annual' | 'monthly' | 'lifetime';

export function Paywall({ p, onClose }: { p: Palette; onClose: () => void }) {
  const { settings, setSettings } = useStore();
  const [plan, setPlan] = useState<PlanId>('annual');
  const [real, setReal] = useState<Plan[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (purchasesConfigured) loadPlans().then(setReal).catch(() => {}); }, []);
  const price = (id: PlanId, fallback: string) => real.find((r) => r.id === id)?.price ?? fallback;
  const say = (t: string, m: string) => (Platform.OS === 'web' ? window.alert(`${t}\n\n${m}`) : Alert.alert(t, m));
  const perks = ['Unlimited habits & goals', 'Full Insights & mood correlations', 'Complete history beyond 30 days'];
  const buy = async () => {
    if (purchasesConfigured) {
      const chosen = real.find((r) => r.id === plan);
      if (!chosen) return say('Not available yet', 'Plans could not be loaded. Check your connection and try again.');
      setBusy(true);
      try { if (await buyPlan(chosen)) onClose(); }
      catch { say('Purchase did not complete', 'You have not been charged. Please try again.'); }
      finally { setBusy(false); }
      return;
    }
    // Preview builds only: switch Plus on locally so the unlocked screens can be seen. No charge is made.
    setSettings((st) => ({ ...st, plus: true }));
    say('Antwise Plus (preview)', 'Preview only: no charge was made. Real purchases are active in the store build.');
    onClose();
  };
  const restore = async () => {
    if (!purchasesConfigured) return say('Restore purchases', 'Nothing to restore in the preview.');
    try { const had = await restorePurchases(); say(had ? 'Restored' : 'Nothing to restore', had ? 'Antwise Plus is active on this device.' : 'No earlier purchase was found for this account.'); if (had) onClose(); }
    catch { say('Could not restore', 'Please try again.'); }
  };
  const Opt = ({ id, title, sub, price, badge }: { id: PlanId; title: string; sub: string; price: string; badge?: string }) => {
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
      <Header p={p} onBack={onClose} backIcon="close" title="Antwise Plus" />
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
        <Opt id="annual" title="Annual" badge="7-day free trial" sub="$2.50 / month, billed yearly" price={price('annual', '$29.99/yr')} />
        <Opt id="monthly" title="Monthly" sub="Flexible month-to-month" price={price('monthly', '$3.99/mo')} />
        <Opt id="lifetime" title="Lifetime" sub="Pay once, yours forever" price={price('lifetime', '$59.99')} />
        <Btn p={p} label={settings.plus ? (purchasesConfigured ? 'You have Antwise Plus' : 'You have Antwise Plus (preview)') : plan === 'annual' ? 'Start 7-day free trial' : 'Continue'} onPress={buy} disabled={settings.plus || busy} />
        <T p={p} v="labelMd" color={p.onSurfaceVariant} style={{ textAlign: 'center' }}>Cancel anytime · No charge today</T>
        <Pressable onPress={restore} accessibilityRole="button" style={{ alignItems: 'center', minHeight: 44, justifyContent: 'center' }}><T p={p} v="labelMd" color={p.primary}>Restore purchases</T></Pressable>
        {settings.plus && !purchasesConfigured ? <Btn p={p} kind="quiet" label="Turn off Plus preview" onPress={() => setSettings((s) => ({ ...s, plus: false }))} /> : null}
      </ScrollView>
    </View>
  );
}
