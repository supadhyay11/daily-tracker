import React,{useState,useEffect} from 'react';
import {View,Pressable,ScrollView,AppState} from 'react-native';
import {Avatar} from '../components/Profile';
import {Btn,Card,Chip,Field,Header,Icon,ProgressRing,RoundButton,T} from '../components/ui';
import {dayKey} from '../storage';
import {useCloud} from '../cloud';
import {useStore} from '../store';
import {useTodayMeetings,fmtTime} from '../calendar';
import {byGoal,dueLabel} from '../goals';
import {emptyDay,keyToDate,uid,Task} from '../data';
import {Palette,mood} from '../theme';
import {clock,daily,minute,Mode,Item,timetable,toggleTask,logHabit} from '../planning';

const row={flexDirection:'row' as const,alignItems:'center' as const,gap:8};
const spread={...row,justifyContent:'space-between' as const};
const content={padding:16,paddingBottom:36,gap:16};
export function MoodRow({p}:{p:Palette}){
 const {today,setToday}=useStore();
 return <View style={spread}>{mood.icons.map((icon,i)=><Pressable key={icon} accessibilityRole="button" accessibilityLabel={mood.labels[i]} accessibilityState={{selected:today.mood===i}} onPress={()=>setToday(d=>({...d,mood:i}))} style={{flex:1,alignItems:'center',paddingVertical:9,gap:4,borderRadius:16,backgroundColor:p.moodBg[i],borderWidth:2,borderColor:today.mood===i?p.primary:'transparent'}}>
 <Icon name={icon} color={p.dark?p.onSurface:mood.colors[i]} size={24}/><T p={p} v="labelSm">{mood.labels[i]}</T></Pressable>)}</View>
}
export function TodayScreen({p,onSettings,onReminders,onHistory,onPlan,onWrapUp,onHealth}:{p:Palette;onSettings:()=>void;onReminders:()=>void;onHistory:()=>void;onPlan:(tab:'tasks'|'habits'|'goals'|'calendar')=>void;onWrapUp:()=>void;onHealth:()=>void}){
 const cloud=useCloud();
 const {settings,days,today,todayKey,setToday,tasks,setTasks,habits,goals,setGoals}=useStore();
 const [now,setNow]=useState(new Date());
 const [picked,choose]=useState('');
 const [planning,open]=useState(false);
 const [mode,setMode]=useState<Mode>('Balanced');
 const [energy,setEnergy]=useState(today.energy??1);
 const [skip,setSkip]=useState<string[]>([]);
 const [newTitle,setNewTitle]=useState('');
 const [newMinutes,setNewMinutes]=useState('20');
 const [newPriority,setNewPriority]=useState<NonNullable<Task['priority']>>('Medium');
 const validNewTask=!!newTitle.trim()&&Number.isInteger(+newMinutes)&&+newMinutes>=1&&+newMinutes<=720;
 const addToDay=()=>{
   if(!validNewTask)return;
   const task:Task={id:uid(),title:newTitle.trim(),date:todayKey,done:false,minutes:+newMinutes,priority:newPriority};
   setTasks(ts=>[...ts,task]);setNewTitle('');setNewMinutes('20');setNewPriority('Medium');
 };

 const [editing,edit]=useState(false);
 const [collapsed,collapse]=useState(false);
 useEffect(()=>{const tick=()=>setNow(new Date());const timer=setInterval(tick,30000);const sub=AppState.addEventListener('change',s=>{if(s==='active')tick()});return()=>{clearInterval(timer);sub.remove()}},[]);
 useEffect(()=>{choose('');open(false);setSkip([])},[todayKey]);
 const key=picked||todayKey,date=keyToDate(key),isToday=key===todayKey,day=days[key]??emptyDay;
 const items=daily(tasks,habits,day,key,date.getDay());
 const {meetings,notice,demo}=useTodayMeetings(settings.calendar,date);
 const offset=(d:Date)=>d.getDate()===date.getDate()&&dayKey(d)===key?d.getHours()*60+d.getMinutes():d<date?0:1440;
 const busy=meetings.filter(m=>!m.allDay).map(m=>({id:m.id,title:m.title,start:offset(m.start),end:m.end?offset(m.end):offset(m.start)+30}));
 const start=Math.max(Math.ceil((now.getHours()*60+now.getMinutes()+1)/5)*5,minute(settings.morning)??480);
 const end=minute(settings.evening)??1230;
 const {free,slots}=timetable(items,busy,start,end,mode,energy,skip);
 const timed=(x:Item)=>planning?slots[x.id]:day.slots?.[x.id]??x.preferred;
 const events=meetings.map(m=>({id:m.id,title:m.title,at:m.allDay?-1:offset(m.start),desc:(m.allDay?'All day':fmtTime(m.start))+' · '+(m.calendar||'Calendar'),item:undefined}));
 const timeline=[...events,...items.map(x=>({id:x.id,title:x.title,at:timed(x)??1500,desc:(timed(x)==null?'Flexible':clock(timed(x)!))+' · '+x.minutes+' min · '+(x.priority?x.priority+' · ':'')+x.kind,item:x}))].sort((a,b)=>a.at-b.at);
 const toggle=(x:Item)=>x.kind==='Task'?setTasks(ts=>toggleTask(ts,x.id)):setToday(d=>{const h=habits.find(h=>h.id===x.id);return h?logHabit(d,h,d.done.includes(x.id)?0:h.target??1):d});
 const pending=items.filter(x=>!x.done),done=items.length-pending.length;
 const active=goals.filter(g=>g.current<g.target).sort(byGoal).slice(0,2);
 const title=(label:string,action:string,press:()=>void)=><View style={spread}><T p={p} v="headlineMd" style={{flexShrink:1}}>{label}</T><Pressable accessibilityRole="button" onPress={press} style={{minHeight:44,justifyContent:'center'}}><T p={p} v="labelLg" color={p.primary}>{action}</T></Pressable></View>;
 const list=<Card p={p} style={{paddingVertical:6}}>
 {notice?<T p={p} v="bodyMd" color={p.onSurfaceVariant}>{notice}</T>:null}
 {demo&&settings.calendar&&<T p={p} v="labelMd">Preview events</T>}
 {timeline.filter(t=>!(t.item?.done&&(planning||collapsed))).map(({id,title,desc,item,at})=>
 <Pressable key={id} disabled={!item||!isToday} accessibilityRole={item?'checkbox':undefined} accessibilityState={item?{checked:planning?!skip.includes(id)&&at<1500:item.done}:undefined} onPress={()=>item&&(planning?setSkip(s=>s.includes(id)?s.filter(y=>y!==id):[...s,id]):toggle(item))} style={{...row,minHeight:62,paddingVertical:10,borderBottomWidth:0.5,borderColor:p.outlineVariant}}>
 <Icon name={!item?'event':planning?(skip.includes(id)?'add-circle-outline':at===1500?'schedule':'remove-circle-outline'):item.done?'check-circle':'radio-button-unchecked'} color={item?.done?(p.dark?'#ADCFB0':'#47654C'):p.primary}/>
 <View style={{flex:1,gap:3}}><T p={p} v="titleMd" style={{textDecorationLine:item?.done?'line-through':'none'}}>{title}</T><T p={p} v="labelMd" color={p.onSurfaceVariant}>{planning&&skip.includes(id)?'Left flexible · Tap to include':planning&&item&&at===1500?'No space · Left flexible':desc}</T></View>
 </Pressable>)}
 {!timeline.length&&<T p={p} v="bodyMd" style={{paddingVertical:14}}>Nothing scheduled yet.</T>}
 {planning&&!pending.length&&<Btn p={p} kind="quiet" label="Add a task in Plan" onPress={()=>onPlan('tasks')}/>}
 </Card>;
 if(planning)return <View style={{flex:1}}><Header p={p} title="Build my day" onBack={()=>open(false)}/><ScrollView contentContainerStyle={content} keyboardShouldPersistTaps="handled">
 <T p={p} v="labelLg" color={p.primary}>{free} min open before {clock(end)}</T>{end<=start&&<T p={p} v="bodyMd">Your planning window has ended for today. Adjust your rhythm in Settings or plan tomorrow from Plan.</T>}
 <T p={p} v="headlineMd">How are you feeling today?</T>
 <View style={{...row,flexWrap:'wrap'}}>{['Low energy','Normal','Energized'].map((t,i)=><Chip p={p} key={t} label={t} on={energy===i} onPress={()=>{setEnergy(i);setToday(d=>({...d,energy:i}));setMode((['Recovery','Balanced','Focus'] as const)[i])}}/>)}</View>
 <View style={{...row,flexWrap:'wrap'}}>{(['Balanced','Focus','Recovery'] as const).map(m=><Chip key={m} p={p} label={m} on={m===mode} onPress={()=>setMode(m)}/>)}</View>
 <Card p={p} tone="primary" style={{gap:8}}><T p={p} v="titleMd">{mode==='Focus'?'Tasks first':mode==='Recovery'?'Habits first':'High priorities first'} · {(mode==='Recovery'?15:5)+(energy===0?10:0)} min breaks</T>
 <T p={p} v="bodyMd">{settings.calendar&&!notice&&!demo?'Timed calendar events stay in place.':'Calendar availability is unverified.'} Tap an activity to leave it flexible. Accepting replaces today’s Antwise time blocks only.</T></Card>
 <Card p={p} style={{gap:10}}>
 <T p={p} v="headlineMd">Add a task for today</T>
 <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Make room for something you need to do. New tasks are saved to your plan and included in the schedule if they fit.</T>
 <Field p={p} value={newTitle} onChangeText={setNewTitle} placeholder="What do you need to do?"/>
 <T p={p} v="labelMd">Duration (minutes)</T>
 <Field p={p} value={newMinutes} onChangeText={v=>setNewMinutes(v.replace(/[^0-9]/g,''))} placeholder="20"/>
 <T p={p} v="labelMd">Priority</T>
 <View style={{...row,flexWrap:'wrap'}}>{(['High','Medium','Low'] as const).map(v=><Chip p={p} key={v} label={v} on={newPriority===v} onPress={()=>setNewPriority(v)}/>)}</View>
 <Btn p={p} kind="secondary" label="+ Add to my day" disabled={!validNewTask} onPress={addToDay}/>
 </Card>
 <T p={p} v="headlineMd">Suggested schedule</T>{list}
 <Btn p={p} label="Accept plan" disabled={!Object.keys(slots).length||notice==='Reading calendars…'} onPress={()=>{setToday(d=>({...d,slots,energy}));open(false);collapse(false)}}/>
 </ScrollView></View>
 return <ScrollView contentContainerStyle={content} keyboardShouldPersistTaps="handled">
 <View style={row}><View style={{flex:1,gap:3}}><T p={p} v="labelLg" color={p.onSurfaceVariant}>{date.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'})}</T>
 <T p={p} v="headlineLg" style={{fontSize:25,lineHeight:31}}>{isToday?'Good '+(now.getHours()<12?'morning':now.getHours()<18?'afternoon':'evening')+(settings.name?', '+settings.name.split(' ')[0]:''):'Your schedule'}</T></View>
 <RoundButton p={p} icon="notifications-none" label="Reminders" onPress={onReminders}/><Avatar p={p} onPress={onSettings}/></View>
 <View style={{flexDirection:'row'}}>{Array.from({length:7},(_,i)=>{const d=keyToDate(todayKey);d.setDate(d.getDate()-d.getDay()+i);const k=dayKey(d),on=k===key,c=on?p.onPrimary:p.onSurface;
 return <Pressable key={k} accessibilityRole="button" accessibilityLabel={d.toDateString()} accessibilityState={{selected:on}} onPress={()=>choose(k)} style={{flex:1,alignItems:'center',paddingVertical:7,borderRadius:18,backgroundColor:on?p.primary:'transparent',gap:3}}>
 <T p={p} v="labelSm" color={c}>{d.toLocaleDateString(undefined,{weekday:'short'})}</T><T p={p} v="titleMd" color={c}>{d.getDate()}</T>
 <View style={{width:5,height:5,borderRadius:4,backgroundColor:days[k]?.done.length||tasks.some(t=>t.date===k&&t.done)?on?c:p.primary:'transparent'}}/></Pressable>})}</View>
 {cloud.user&&cloud.syncError&&<Card p={p} style={{gap:8}}><T p={p} v="bodyMd">Cloud sync unavailable · changes saved locally.</T><Chip p={p} label="Retry sync" onPress={cloud.retrySync}/></Card>}
 {!isToday?<><Btn p={p} kind="secondary" label="Back to today" onPress={()=>choose('')}/>{list}</>:<>
 <Card p={p} style={{gap:12,borderRadius:22}}>
 <View style={spread}><View style={row}><Icon name="wb-sunny" color={p.dark?'#FBBB4A':'#7E5700'} size={18}/><T p={p} v="labelLg">Your Daily Reset</T></View>
 <T p={p} v="labelMd" color={p.primary}>{notice?'Calendar pending':!settings.calendar?'Calendar off':free+' min open'}</T></View>
 <T p={p} v="headlineMd">{!pending.length?'Make space for what matters.':'Let’s make today manageable.'}</T>
 <T p={p} v="bodyMd" color={p.onSurfaceVariant}>{notice||(!settings.calendar?'Planning from your tasks and habits only.':busy.find(b=>b.start>=start)?'Next up · '+clock(busy.find(b=>b.start>=start)!.start)+' · '+busy.find(b=>b.start>=start)!.title:'No more timed events ahead.')}</T>
 <View style={{...row, gap:6}}>{['Events','Open tasks','Habits left'].map((t,i)=><View key={t} style={{flex:1,padding:9,backgroundColor:i===0?p.primaryContainer:i===1?(p.dark?'#382B14':'#FBF1DC'):(p.dark?'#223326':'#E4EFE5'),borderRadius:13}}><T p={p} v="titleLg">{i===0?meetings.length:pending.filter(x=>x.kind===(i===1?'Task':'Habit')).length}</T><T p={p} v="labelMd" color={p.onSurfaceVariant}>{t}</T></View>)}</View>
 <Btn p={p} label={day.slots?'Rebuild my day':'Build my day'} onPress={()=>{setSkip([]);open(true)}}/>
 </Card>
 <View>{title("Today’s focus",editing?'Done':'Edit',()=>edit(!editing))}
 {editing||!day.bigThing?<Field p={p} value={day.bigThing} placeholder="What matters most today?" onChangeText={bigThing=>{edit(true);setToday(d=>({...d,bigThing,bigDone:false}))}}/>:<Pressable style={{...row,minHeight:46}} onPress={()=>setToday(d=>({...d,bigDone:!d.bigDone}))}><Icon name={day.bigDone?'check-circle':'radio-button-unchecked'} color={p.primary}/><T p={p} v="bodyLg" style={{flex:1,textDecorationLine:day.bigDone?'line-through':'none'}}>{day.bigThing}</T></Pressable>}</View>
 <Pressable onPress={onHistory} style={row}><ProgressRing p={p} value={items.length?done/items.length:0}/><View style={{flex:1}}><T p={p} v="titleMd">{done} of {items.length} completed</T><T p={p} v="bodyMd" color={p.onSurfaceVariant}>View your history</T></View><Icon name="chevron-right" color={p.primary}/></Pressable>
 <View>{title("Today’s timeline",done?collapsed?'Show done':'Hide done':'Plan',()=>done?collapse(!collapsed):onPlan('calendar'))}{list}</View>
 <View style={{gap:8}}>{title('Priority goals',active.length?'See all':'Add goal',()=>onPlan('goals'))}
 {active.map(g=><Card key={g.id} p={p} style={{gap:9}}><T p={p} v="titleLg">{g.title}</T><T p={p} v="bodyMd">{g.current} of {g.target} · {dueLabel(g,key)}</T><View style={{backgroundColor:p.surfaceContainer,height:6,borderRadius:6}}><View style={{height:6,borderRadius:6,backgroundColor:p.primary,width:`${100*Math.max(0,Math.min(1,g.current/Math.max(1,g.target)))}%`}}/></View>
 <View style={spread}><T p={p} v="bodyMd" style={{flex:1}}>{tasks.find(t=>t.goalId===g.id&&!t.done)?.title??g.milestones?.find(m=>!m.done)?.title??(g.priority??'Medium')+' priority'}</T><Chip p={p} on label={g.target===1?'Complete':'Log +1'} onPress={()=>setGoals(gs=>gs.map(x=>x.id===g.id?{...x,current:Math.min(x.current+1,x.target)}:x))}/></View></Card>)}</View>
 <Card p={p} style={{gap:12}}>{title('Quick check-in','More',onHealth)}<MoodRow p={p}/><View style={spread}><T p={p} v="titleMd">Water · {today.water} ml</T><Chip p={p} on label="+250 ml" onPress={()=>setToday(d=>({...d,water:d.water+250}))}/></View></Card>
 <Btn p={p} kind="secondary" label="Evening Reset" onPress={onWrapUp}/>
 </>}
 </ScrollView>
}
