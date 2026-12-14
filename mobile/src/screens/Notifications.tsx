import React,{useState,useEffect} from 'react';
import {Platform,ScrollView,View} from 'react-native';
import * as N from 'expo-notifications';
import {useStore} from '../store';
import {plan} from '../reminderPlan';
import {Btn,Card,Header,Icon,Label,T} from '../components/ui';
import {Palette} from '../theme';
export function NotificationsScreen({p,onBack,onSettings}:{p:Palette;onBack:()=>void;onSettings:()=>void}){
 const {settings,habits,tasks,days}=useStore();
 const [items,setItems]=useState<N.Notification[]>([]);
 const [error,setError]=useState(false);
 useEffect(()=>{if(Platform.OS!=='web')N.getPresentedNotificationsAsync().then(setItems).catch(()=>setError(true))},[]);
 const upcoming=plan(settings,habits,tasks,days).slice(0,6);
 return <View style={{flex:1}}><Header p={p} title="Notifications" onBack={onBack}/><ScrollView contentContainerStyle={{padding:16,gap:16}}>
 <T p={p} v="headlineMd">Your gentle reminders</T>
 {items.length?<Btn p={p} kind="secondary" label="Mark all read" onPress={async()=>{try{await N.dismissAllNotificationsAsync();setItems([])}catch{setError(true)}}}/>:<Card p={p} style={{gap:8}}><Icon name="notifications-none" color={p.primary} size={28}/><T p={p} v="titleLg">All caught up</T><Label p={p}>{error?'Could not load delivered notifications.':Platform.OS==='web'?'Device notifications appear in the phone app.':'No notifications currently in your notification center.'}</Label></Card>}
 {items.map(n=><Card key={n.request.identifier} p={p} style={{gap:6}}><T p={p} v="titleMd">{n.request.content.title??'Antwise'}</T><T p={p} v="bodyMd">{n.request.content.body}</T><Label p={p}>{new Date(n.date).toLocaleString()}</Label></Card>)}
 <T p={p} v="headlineMd">Upcoming reminders</T><Label p={p}>Based on your preferences. Delivery requires device permission.</Label>{upcoming.map((r,i)=><Card key={i} p={p} style={{gap:6}}><T p={p} v="titleMd">{r.body}</T><Label p={p}>{new Date(r.at).toLocaleString()}</Label></Card>)}{!upcoming.length&&<Label p={p}>No reminders planned.</Label>}
 <Btn p={p} label="Notification preferences" onPress={onSettings}/>
 </ScrollView></View>
}
