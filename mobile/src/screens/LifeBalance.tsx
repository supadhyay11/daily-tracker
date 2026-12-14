import React,{useState} from 'react';
import {ScrollView,View} from 'react-native';
import Svg,{Polygon,Line,Circle,Text as SvgText} from 'react-native-svg';
import {areas,Area} from '../planning';
import {dayKey} from '../storage';
import {useStore} from '../store';
import {Palette} from '../theme';
import {Btn,Card,Chip,Field,Header,Label,T} from '../components/ui';

export function LifeBalance({p,onBack,onPlan}:{p:Palette;onBack:()=>void;onPlan?:()=>void}){
 const {tasks,habits,days,settings,setSettings}=useStore();
 const [edit,setEdit]=useState(false);
 const now=new Date(),start=new Date(now);start.setDate(now.getDate()-((now.getDay()+6)%7));
 const keys=Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);return {key:dayKey(d),dow:d.getDay()}});
 const targets=settings.areaTargets??{};
 const rows=areas.map(area=>{
 const ts=tasks.filter(t=>t.area===area&&keys.some(d=>d.key===t.date));
 const hs=habits.filter(h=>h.area===area);
 const planned=ts.reduce((n,t)=>n+(t.minutes??20),0)+keys.reduce((n,d)=>n+hs.filter(h=>!h.paused&&h.days.includes(d.dow)&&!days[d.key]?.skipped?.includes(h.id)).reduce((a,h)=>a+(h.minutes??15),0),0);
 const done=ts.filter(t=>t.done).reduce((n,t)=>n+(t.minutes??20),0)+keys.reduce((n,d)=>n+hs.filter(h=>days[d.key]?.done.includes(h.id)).reduce((a,h)=>a+(h.minutes??15),0),0);
 return {area,planned,done,target:(targets[area]??0)*60};
 });
 const point=(i:number,r:number)=>{const a=i*2*Math.PI/7-Math.PI/2;return [160+Math.cos(a)*r,125+Math.sin(a)*r]};
 const shape=(vals:number[])=>vals.map((v,i)=>point(i,v*83).join(',')).join(' ');
 const max=Math.max(60,...rows.map(r=>Math.max(r.planned,r.target,r.done)));
 const nudge=rows.filter(r=>r.target>r.planned).sort((a,b)=>(b.target-b.planned)-(a.target-a.planned))[0];
 const hours=(m:number)=> (Math.round(m/6)/10)+'h';
 return <View style={{flex:1}}><Header p={p} title="Life balance" onBack={onBack}/><ScrollView contentContainerStyle={{padding:16,gap:16,paddingBottom:32}} keyboardShouldPersistTaps="handled">
 <Label p={p}>THIS WEEK · {start.toLocaleDateString(undefined,{month:'short',day:'numeric'})}</Label><T p={p} v="headlineLg">Priorities vs. time spent</T>
 <Card p={p} style={{gap:10}}>
 <Svg width="100%" height={254} viewBox="0 0 320 254" accessibilityLabel="Weekly targets and completed estimated hours">
 {[.25,.5,.75,1].map(r=><Polygon key={r} points={shape(areas.map(()=>r))} stroke={p.outlineVariant} fill="none"/>)}
 {areas.map((a,i)=>{const [x,y]=point(i,83),[lx,ly]=point(i,111);return <React.Fragment key={a}><Line x1={160} y1={125} x2={x} y2={y} stroke={p.outlineVariant}/><SvgText x={lx} y={ly+4} fontSize={11} fill={p.onSurface} textAnchor="middle">{a}</SvgText></React.Fragment>})}
 <Polygon points={shape(rows.map(r=>r.target/max))} fill="#9B9BA0" fillOpacity={0.16} stroke={p.outline} strokeWidth={1.5}/>
 <Polygon points={shape(rows.map(r=>r.done/max))} fill={p.primary} fillOpacity={0.25} stroke={p.primary} strokeWidth={2}/>
 </Svg>
 <Label p={p}>Indigo · Completed estimates   Gray · Weekly targets</Label>
 <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Based on your tagged tasks and habits, using their estimated durations. Calendar and health data are excluded.</T></Card>
 <Card p={p} tone="primary" style={{gap:8}}><T p={p} v="titleLg">Gentle nudge</T><T p={p} v="bodyMd">{nudge?'Make space for '+nudge.area.toLowerCase()+'. Your plan is '+hours(nudge.target-nudge.planned)+' below your weekly target.':'Set weekly targets and tag your activities to see where your time goes.'}</T>{onPlan&&<Btn p={p} label="Make space" onPress={onPlan}/>}</Card>
 <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><T p={p} v="headlineMd">Your 7 life areas</T><Chip p={p} label={edit?'Done':'Adjust targets'} on onPress={()=>setEdit(!edit)}/></View>
 {rows.map(r=><Card key={r.area} p={p} style={{gap:8}}><View style={{flexDirection:'row',justifyContent:'space-between'}}><T p={p} v="titleLg">{r.area}</T><T p={p} v="labelMd">{hours(r.done)} done · {hours(r.planned)} planned</T></View>
 {edit?<View style={{gap:4}}><Label p={p}>Weekly target (hours)</Label><Field p={p} value={String(targets[r.area]??0)} onChangeText={v=>{const n=Number(v.replace(/[^0-9.]/g,''));if(Number.isFinite(n)&&n>=0&&n<=168)setSettings(s=>({...s,areaTargets:{...s.areaTargets,[r.area]:n}}))}}/></View>:<Label p={p}>{r.target?hours(r.target)+' target':'No weekly target'}</Label>}
 <View style={{height:7,borderRadius:6,backgroundColor:p.outlineVariant,overflow:'hidden'}}><View style={{height:7,backgroundColor:p.primary,width:`${Math.min(100,(r.done/(r.target||r.planned||1))*100)}%`}}/></View>
 </Card>)}
 </ScrollView></View>
}
