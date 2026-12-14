import React, { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, View } from 'react-native';
import { Btn, Card, Header, Icon, Label, T } from '../components/ui';
import { paywallEnabled } from '../features';
import { useStore } from '../store';
import { Plan, buyPlan, loadPlans, purchasesConfigured, restorePurchases } from '../purchases';
import { Palette, space } from '../theme';

type PlanId = 'annual' | 'monthly' | 'lifetime';

export function Paywall({ p, onClose }: { p: Palette; onClose: () => void }) {
  const { settings, setSettings } = useStore();
  const [plan, setPlan] = useState<PlanId>('annual');
  const [real, setReal] = useState<Plan[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (purchasesConfigured) loadPlans().then(plans => { setReal(plans); if (plans.length) setPlan(plans[0].id); }).catch(() => {}); }, []);

  const say = (t: string, m: string) => (Platform.OS === 'web' ? window.alert(`${t}\n\n${m}`) : Alert.alert(t, m));
  const perks = ['Unlimited habits and full history', 'Explore deeper patterns in your mood and routines', 'See your full habit consistency view'];
  const buy = async () => {
    if (purchasesConfigured) {
      const chosen = real.find((r) => r.id === plan);
      if (!chosen) return say('Not available yet', 'Plans could not be loaded. Check your connection and try again.');
      setBusy(true);
      try { if (await buyPlan(chosen)) onClose(); }
      catch { say('Purchase did not complete', 'Check your store account before trying again.'); }
      finally { setBusy(false); }
      return;
    }
    // Preview builds only: switch Plus on locally so the unlocked screens can be seen. No charge is made.
    setSettings((st) => ({ ...st, plus: true }));
    say('Antwise Plus (preview)', 'Preview only: no charge was made. This preview is local to this device.');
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
        <T p={p} v="headlineLg" style={{ fontSize: 28, lineHeight: 34 }}>Make every day feel intentional.</T>
        <T p={p} v="bodyMd" color={p.onSurfaceVariant}>{!paywallEnabled ? 'Plus is unlocked in this build. You have no payments or automatic renewals through this preview.' : purchasesConfigured ? 'Choose a plan to unlock Plus.' : 'Preview only. No payment will be taken.'}</T>
        <Card p={p} style={{ gap: space.sm }}>
          {perks.map((x) => (
            <View key={x} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Icon name="check-circle" size={20} color={p.primary} /><T p={p} v="bodyMd">{x}</T>
            </View>
          ))}
        </Card>
        {!paywallEnabled ? <Card p={p} tone="primary" style={{gap:8}}>
          <T p={p} v="titleLg">Subscription preview</T>
          <T p={p} v="bodyMd">Monthly and annual plans are planned. Purchases are unavailable in this build; Plus features are unlocked.</T>
        </Card> : <>
          {purchasesConfigured && real.map(r => <Opt key={r.id} id={r.id} title={{annual:'Annual',monthly:'Monthly',lifetime:'Lifetime'}[r.id]}
            sub={{annual:'Renews yearly',monthly:'Renews monthly',lifetime:'One-time purchase'}[r.id]} price={r.price}/>)}
          {purchasesConfigured && !real.length && <Label p={p}>Store plans unavailable. Reopen this screen to retry.</Label>}
          <Btn p={p} label={settings.plus ? 'Plus active' : purchasesConfigured ? 'Continue' : 'Preview Plus'} onPress={buy}
            disabled={settings.plus || busy || (purchasesConfigured && !real.some(r => r.id === plan))}/>
          {purchasesConfigured && <Btn p={p} kind="quiet" label="Restore purchases" onPress={restore}/>}
          {settings.plus && !purchasesConfigured && <Btn p={p} kind="quiet" label="Turn off Plus preview" onPress={() => setSettings((s) => ({ ...s, plus: false }))}/>}
        </>}
      </ScrollView>
    </View>
  );
}
