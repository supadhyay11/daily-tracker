import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Btn, Field, Header, Icon, Pill, T, Card, Label } from '../components/ui';
import { uid, keyToDate } from '../data';
import { dayKey } from '../storage';
import { useStore } from '../store';
import { Palette, space } from '../theme';

export function JournalScreen({ p, id, onBack }: { p: Palette; id: string | null; onBack: () => void }) {
  const { journal, setJournal, today, setToday } = useStore();
  const existing = id ? journal.find((j) => j.id === id) : undefined;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const words = body.trim() ? body.trim().split(/\s+/).length : 0;
  const date = existing ? existing.date : dayKey();
  const save = () => {
    if (!title.trim() && !body.trim()) return onBack();
    if (existing) setJournal((js) => js.map((j) => (j.id === existing.id ? { ...j, title: title.trim(), body } : j)));
    else setJournal((js) => [...js, { id: uid(), date, title: title.trim(), body }]);
    onBack();
  };
  return (
    <View style={{ flex: 1 }}>
      <Header p={p} onBack={onBack} backIcon="close" right={<Pill p={p} label="Save" onPress={save} />} title={keyToDate(date).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} />
      <ScrollView contentContainerStyle={{ padding: space.md, gap: space.md, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <Card p={p} tone="primary" style={{gap:6}}><Label p={p}>TODAY’S PROMPT</Label><T p={p} v="titleLg">What is one thing that would make today feel meaningful?</T></Card>
        <Field p={p} value={title} onChangeText={setTitle} placeholder="Title" style={{ backgroundColor: 'transparent', borderWidth: 0, borderBottomWidth: 1, borderRadius: 0, fontSize: 20 }} />
        <Field p={p} multiline value={body} onChangeText={setBody} placeholder="Write freely." style={{ backgroundColor: 'transparent', borderWidth: 0, minHeight: 300, fontSize: 16, lineHeight: 24 }} />
        {date===dayKey()&&<Card p={p} style={{gap:8}}><T p={p} v="headlineMd">Three small gratitudes</T><Field p={p} multiline value={today.gratitude} onChangeText={gratitude=>setToday(d=>({...d,gratitude}))} placeholder="What felt good today?"/></Card>}
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="lock" size={14} color={p.onSurfaceVariant} />
            <T p={p} v="labelSm" color={p.onSurfaceVariant}>Private journal · sync if signed in</T>
          </View>
          <T p={p} v="labelSm" color={p.onSurfaceVariant}>{`${words} words`}</T>
        </View>
        {existing ? <Btn p={p} kind="quiet" label="Delete entry" onPress={() => { setJournal((js) => js.filter((j) => j.id !== existing.id)); onBack(); }} /> : null}
      </ScrollView>
    </View>
  );
}
