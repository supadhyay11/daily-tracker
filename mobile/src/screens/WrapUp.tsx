import React,{useState} from 'react';
import {Pressable,ScrollView,View} from 'react-native';
import {Btn,Card,Chip,Field,Header,Icon,Label,T} from '../components/ui';
import {MoodRow} from './TodayScreen';
import {emptyDay,keyToDate} from '../data';
import {dayKey} from '../storage';
import {useStore} from '../store';
import {Palette} from '../theme';

export function WrapUp({p,onClose}:{p:Palette;onClose:()=>void}){
 const {today,todayKey,tasks,habits,setTasks,setDays,setToday,days}=useStore();
 const tomorrow=keyToDate(todayKey);tomorrow.setDate(tomorrow.getDate()+1);const next=dayKey(tomorrow);
 const [intention,setIntention]=useState(days[next]?.bigThing??'');
 const done=tasks.filter(t=>t.date===todayKey&&t.done);
 const checked=habits.filter(h=>today.done.includes(h.id));
 return <View style={{flex:1}}><Header p={p} title="Evening Reset" onBack={onClose}/><ScrollView contentContainerStyle={{padding:16,gap:16,paddingBottom:32}} keyboardShouldPersistTaps="handled">
 <Card p={p} tone="primary" style={{gap:10}}><Icon name="nights-stay" color={p.primary} size={30}/><T p={p} v="headlineLg">You showed up with care today.</T><T p={p} v="bodyLg" color={p.onSurfaceVariant}>Let’s gently wrap up what’s open so your evening stays yours.</T></Card>
 <T p={p} v="headlineMd">Completed today</T><Card p={p} style={{gap:8}}>{[...done.map(t=>t.title),...checked.map(h=>h.name),...(today.bigDone&&today.bigThing?[today.bigThing]:[])].map((label,i)=><View key={i} style={{flexDirection:'row',alignItems:'center',gap:8}}><Icon name="check-circle" color={p.primary}/><T p={p} v="bodyMd" style={{flex:1}}>{label}</T></View>)}{!done.length&&!checked.length&&!today.bigDone&&<Label p={p}>Every day is different. A pause counts, too.</Label>}</Card>
 <T p={p} v="headlineMd">Move to tomorrow?</T>
 {tasks.filter(t=>t.date===todayKey&&!t.done).map(t=><Card p={p} key={t.id} style={{flexDirection:'row',alignItems:'center',gap:10}}><View style={{flex:1}}><T p={p} v="titleMd">{t.title}</T><Label p={p}>{t.minutes??20} min · {t.priority??'Medium'} priority</Label></View><Chip p={p} on label="Move" onPress={()=>{setTasks(ts=>ts.map(x=>x.id===t.id?{...x,date:next}:x));setToday(d=>{const slots={...d.slots};delete slots[t.id];return {...d,slots}})}}/></Card>)}
 {!tasks.some(t=>t.date===todayKey&&!t.done)&&<Label p={p}>No unfinished tasks today.</Label>}
 <T p={p} v="headlineMd">How did today feel?</T><MoodRow p={p}/>
 <Label p={p}>One small gratitude</Label><Field p={p} multiline value={today.gratitude} onChangeText={gratitude=>setToday(d=>({...d,gratitude}))} placeholder="Something that felt good"/>
 <Label p={p}>One intention for tomorrow</Label><Field p={p} value={intention} onChangeText={setIntention} placeholder="What matters most tomorrow?"/>
 <Btn p={p} label="Complete Evening Reset" onPress={()=>{setDays(ds=>({...ds,[next]:{...(ds[next]??emptyDay),bigThing:intention,bigDone:ds[next]?.bigThing===intention?!!ds[next]?.bigDone:false},[todayKey]:{...(ds[todayKey]??emptyDay),resetDone:true}}));onClose()}}/>
 </ScrollView></View>
}
