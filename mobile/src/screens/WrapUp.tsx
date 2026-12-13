import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Btn, Card, Chip, Field, Header, Icon, Label, T } from '../components/ui';
import { useStore } from '../store';
import { Palette, mood, radius, space } from '../theme';

const IDEAS = ['Morning coffee', 'A good conversation', 'Time outside'];

export function WrapUp({ p, onClose }: { p: Palette; onClose: () => void }) {
  const { today, setToday, habits } = useStore();
  const [step, setStep] = useState(1);
  const dow = new Date().getDay();
  const todays = habits.filter((h) => h.days.includes(dow));
  const done = todays.filter((h) => today.done.includes(h.id)).length;
  const Dots = (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {[1, 2, 3].map((n) => <View key={n} style={{ height: 6, width: n === step ? 24 : 6, borderRadius: 3, backgroundColor: n === step ? p.primary : p.outlineVariant }} />)}
    </View>
  );
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: space.md }}>
        {Dots}
        <Pressable accessibilityLabel="Close" onPress={onClose} style={{ padding: space.sm }}><Icon name="close" size={22} color={p.onSurface} /></Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: space.md, gap: space.md, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        {step === 1 && (
          <>
            <Label p={p}>Evening reset · 60 sec</Label>
            <T p={p} v="headlineLg">How did today feel overall?</T>
            <View style={{ flexDirection: 'row', gap: space.xs }}>
              {mood.icons.map((ic, i) => {
                const on = today.mood === i;
                return (
                  <Pressable key={ic} accessibilityRole="button" accessibilityLabel={`Mood ${i + 1}: ${mood.labels[i]}`} accessibilityState={{ selected: on }}
                    onPress={() => setToday((d) => ({ ...d, mood: i }))}
                    style={{ flex: 1, paddingVertical: space.sm, borderRadius: radius.md, alignItems: 'center', gap: 4, backgroundColor: p.moodBg[i], borderWidth: on ? 2 : 1, borderColor: on ? mood.colors[i] : 'transparent' }}>
                    <Icon name={ic} size={26} color={mood.colors[i]} />
                    <T p={p} v="labelSm" color={mood.colors[i]}>{mood.labels[i]}</T>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
        {step === 2 && (
          <>
            <Label p={p}>One quiet moment</Label>
            <T p={p} v="headlineLg">What's one thing you're grateful for today?</T>
            <Field p={p} multiline value={today.gratitude} onChangeText={(t) => setToday((d) => ({ ...d, gratitude: t }))} placeholder="Something small that felt good..." />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
              {IDEAS.map((i) => <Chip key={i} p={p} label={i} onPress={() => setToday((d) => ({ ...d, gratitude: d.gratitude ? `${d.gratitude} ${i}.` : i }))} />)}
            </View>
          </>
        )}
        {step === 3 && (
          <>
            <View style={{ alignItems: 'center', gap: space.sm, marginTop: space.md }}>
              <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: p.primaryContainer, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="nights-stay" size={28} color={p.primary} />
              </View>
              <T p={p} v="headlineLg" style={{ fontSize: 28, lineHeight: 34 }}>You showed up today</T>
              <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Rest well. Tomorrow is a fresh start.</T>
            </View>
            <Card p={p} style={{ gap: space.sm }}>
              <Line p={p} l="Today’s intention" v={today.bigThing ? (today.bigDone ? 'Done' : 'Carry forward if you like') : 'None set'} />
              <Line p={p} l="Small wins" v={`${done} habits completed`} />
              <Line p={p} l="Mood" v={today.mood != null ? mood.labels[today.mood] : 'Not logged'} color={today.mood != null ? mood.colors[today.mood] : undefined} />
              {today.gratitude.trim() ? (
                <View style={{ gap: 2 }}><Label p={p}>Gratitude</Label><T p={p} v="bodyMd">{`"${today.gratitude.trim()}"`}</T></View>
              ) : null}
            </Card>
          </>
        )}
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {step > 1 && step < 3 ? <Btn p={p} kind="secondary" label="Back" onPress={() => setStep(step - 1)} /> : null}
          <Btn p={p} style={{ flex: 1 }} label={step === 1 ? 'Next' : step === 2 ? 'Finish day' : 'Done'} onPress={() => (step < 3 ? setStep(step + 1) : onClose())} />
        </View>
      </ScrollView>
    </View>
  );
}

function Line({ p, l, v, color }: { p: Palette; l: string; v: string; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: p.outlineVariant, paddingBottom: space.sm }}>
      <T p={p} v="bodyMd">{l}</T><T p={p} v="labelLg" color={color ?? p.primary}>{v}</T>
    </View>
  );
}
