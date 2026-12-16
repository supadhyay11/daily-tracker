import React,{useEffect,useState} from 'react';
import {Pressable,ScrollView,View} from 'react-native';
import {Btn,Card,Chip,Field,Icon,Label,Sheet,T,RoundButton} from '../components/ui';
import {DatePicker} from '../components/DatePicker';
import {Task,uid} from '../data';
import {dayKey} from '../storage';
import {areas,clock,minute,toggleTask} from '../planning';
import {priorities} from '../goals';
import {useStore} from '../store';
import {Palette} from '../theme';

const row={flexDirection:'row' as const,alignItems:'center' as const,gap:8};
const chips={...row,flexWrap:'wrap' as const};
const filters=['Today','Upcoming','Overdue','Someday','Completed','All'] as const;
const times=['','7:00 AM','8:00 AM','9:00 AM','10:30 AM','12:00 PM','3:00 PM','6:00 PM','9:00 PM'];
export function TasksTab({p,focusSignal}:{p:Palette;focusSignal:number}){
 const {tasks,setTasks,goals,todayKey,days}=useStore();
 const [filter,setFilter]=useState<typeof filters[number]>('Today');
 const [search,setSearch]=useState('');
 const [create,setCreate]=useState(false);
 const [selected,select]=useState<string|null>(null);
 const [editing,edit]=useState(false);
 useEffect(()=>{if(focusSignal>0){select(null);setCreate(true);edit(true)}},[focusSignal]);
 const task=tasks.find(t=>t.id===selected);
 const match=(t:Task,f:typeof filter)=>f==='Completed'?t.done:f==='All'?true:!t.done&&(f==='Today'?t.date===todayKey:f==='Upcoming'?t.date>todayKey:f==='Overdue'?!!t.date&&t.date<todayKey:!t.date);
 const items=tasks.filter(t=>match(t,filter)&&t.title.toLowerCase().includes(search.trim().toLowerCase())).sort((a,b)=>a.date.localeCompare(b.date)||priorities.indexOf(a.priority??'Medium')-priorities.indexOf(b.priority??'Medium'));
 const toggle=(id:string)=>setTasks(ts=>toggleTask(ts,id));
 const close=()=>{select(null);setCreate(false);edit(false)};
 return <>
 <Field p={p} value={search} onChangeText={setSearch} placeholder="Search tasks"/>
 <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:6}}>{filters.map(f=><Chip key={f} p={p} label={f+' ('+tasks.filter(t=>match(t,f)).length+')'} on={filter===f} onPress={()=>setFilter(f)}/>)}</ScrollView>
 <Btn p={p} kind="secondary" label="+ New task" onPress={()=>{select(null);setCreate(true);edit(true)}}/>
 {!items.length?<Card p={p} style={{gap:8,alignItems:'center'}}><Icon name="spa" size={32} color={p.primary}/><T p={p} v="titleLg">A little breathing room</T><T p={p} v="bodyMd" color={p.onSurfaceVariant}>No matching tasks. Make space for one small priority.</T></Card>:items.map(t=><Card key={t.id} p={p} style={{...row,padding:12}}>
 <Pressable accessibilityRole="checkbox" accessibilityLabel={'Complete '+t.title} accessibilityState={{checked:t.done}} onPress={()=>toggle(t.id)} style={{width:44,height:44,justifyContent:'center',alignItems:'center'}}><Icon name={t.done?'check-circle':'radio-button-unchecked'} color={p.primary}/></Pressable>
 <Pressable style={{flex:1,gap:5,minHeight:44}} onPress={()=>{select(t.id);edit(false)}}>
 <T p={p} v="titleMd" style={{textDecorationLine:t.done?'line-through':'none'}}>{t.title}</T>
 <T p={p} v="labelMd" color={p.onSurfaceVariant}>{[t.date===todayKey?'Today':t.date||'Someday',t.date&&days[t.date]?.slots?.[t.id]!=null?clock(days[t.date].slots![t.id]):t.time,(t.minutes??20)+' min',t.priority??'Medium',t.area].filter(Boolean).join(' · ')}</T>
 {t.subtasks?.length?<Label p={p}>{t.subtasks.filter(x=>x.done).length}/{t.subtasks.length} subtasks</Label>:null}
 {t.goalId&&<Label p={p}>{goals.find(g=>g.id===t.goalId)?.title??''}</Label>}
 </Pressable><Icon name="chevron-right" color={p.outline}/>
 </Card>)}
 {(create||task)&&editing&&<TaskEditor key={task?.id??'new'} p={p} task={task} onClose={close} onSaved={t=>{setFilter(t.done?'Completed':t.date===todayKey?'Today':!t.date?'Someday':t.date<todayKey?'Overdue':'Upcoming');close()}}/>}
 {task&&!editing&&<Sheet p={p} visible title="Task details" onClose={close}>
 <ScrollView contentContainerStyle={{gap:14}}>
 <View style={chips}><Chip p={p} on label={(task.priority??'Medium')+' priority'}/>{task.area&&<Chip p={p} label={task.area}/>}</View>
 <T p={p} v="headlineLg">{task.title}</T><T p={p} v="bodyMd">{task.notes||'No notes added.'}</T>
 <Card p={p} style={{gap:8}}><Label p={p}>Due date & time</Label><T p={p} v="titleMd">{task.date||'Someday'}{task.time?' · '+task.time:''}</T>{task.repeat&&<Label p={p}>Repeats {task.repeat.toLowerCase()}</Label>}{task.reminderMinutes!=null&&<Label p={p}>Reminder · {task.reminderMinutes} min before preferred time</Label>}<Label p={p}>Estimated duration</Label><T p={p} v="titleMd">{task.minutes??20} minutes</T>{task.goalId&&<><Label p={p}>Linked goal</Label><T p={p} v="titleMd">{goals.find(g=>g.id===task.goalId)?.title??'Unavailable'}</T></>}</Card>
 <Label p={p}>Subtasks · {task.subtasks?.filter(x=>x.done).length??0}/{task.subtasks?.length??0}</Label>
 {task.subtasks?.map((x,i)=><Pressable key={i} accessibilityRole="checkbox" accessibilityState={{checked:x.done}} style={{...row,minHeight:44}} onPress={()=>setTasks(ts=>ts.map(t=>t.id===task.id?{...t,subtasks:t.subtasks?.map((y,j)=>i===j?{...y,done:!y.done}:y)}:t))}><Icon name={x.done?'check-circle':'radio-button-unchecked'} color={p.primary}/><T p={p} v="bodyMd" style={{flex:1}}>{x.title}</T></Pressable>)}
 </ScrollView><Btn p={p} label={task.done?'Mark incomplete':'Mark task complete'} onPress={()=>{toggle(task.id);close()}}/><Btn p={p} kind="secondary" label="Edit task" onPress={()=>edit(true)}/>
 </Sheet>}
 </>;
}
function TaskEditor({p,task,onClose,onSaved}:{p:Palette;task?:Task;onClose:()=>void;onSaved:(t:Task)=>void}){
 const {setTasks,goals,setDays}=useStore();
 const [title,setTitle]=useState(task?.title??'');
 const [notes,setNotes]=useState(task?.notes??'');
 const [date,setDate]=useState(task?.date??dayKey());
 const [time,setTime]=useState(task?.time??'');
 const [repeat,setRepeat]=useState(task?.repeat);
 const [reminder,setReminder]=useState(task?.reminderMinutes);
 const [duration,setDuration]=useState(String(task?.minutes??20));
 const [priority,setPriority]=useState<Task['priority']>(task?.priority??'Medium');
 const [area,setArea]=useState(task?.area);
 const [goalId,setGoalId]=useState(task?.goalId);
 const [subtasks,setSubtasks]=useState(task?.subtasks??[]);
 const [step,setStep]=useState('');
 const [confirm,setConfirm]=useState(false);
 const valid=title.trim()&&(!date||!time||minute(time)!=null)&&Number.isInteger(+duration)&&+duration>=1&&+duration<=720;
 const save=()=>{
 if(!valid)return;
 const next:Task={...task,id:task?.id??uid(),title:title.trim(),notes,date,time:date?time||undefined:undefined,minutes:+duration,priority,area,goalId,repeat:date?repeat:undefined,reminderMinutes:date&&time?reminder:undefined,subtasks:step.trim()?[...subtasks,{title:step.trim(),done:false}]:subtasks,done:task?.done??false};
 setTasks(ts=>task?ts.map(t=>t.id===task.id?next:t):[...ts,next]);
 if(task&&(task.date!==next.date||task.time!==next.time||task.minutes!==next.minutes))setDays(ds=>{const day=ds[task.date];if(!day?.slots)return ds;const slots={...day.slots};delete slots[task.id];return {...ds,[task.date]:{...day,slots}}});
 onSaved(next);
 };
 return <Sheet p={p} visible onClose={onClose} title={task?'Edit task':'New task'}>
 <ScrollView contentContainerStyle={{gap:12}} keyboardShouldPersistTaps="handled">
 <Label p={p}>Task title</Label><Field p={p} value={title} onChangeText={setTitle} placeholder="What needs your attention?"/>
 <Label p={p}>Notes</Label><Field p={p} multiline value={notes} onChangeText={setNotes} placeholder="Add a little context"/>
 <Label p={p}>Priority</Label><View style={chips}>{priorities.map(x=><Chip key={x} p={p} label={x} on={priority===x} onPress={()=>setPriority(x)}/>)}</View>
 <Label p={p}>Date</Label><DatePicker p={p} value={date} change={setDate} optional/>
 {date&&<><Label p={p}>Preferred time</Label><View style={chips}>{times.map(x=><Chip key={x} p={p} label={x||'Flexible'} on={time===x} onPress={()=>setTime(x)}/>)}</View><Field p={p} value={time} onChangeText={setTime} placeholder='Custom time, e.g. 10:15 AM'/><Label p={p}>Repeat after completion</Label><View style={chips}>{(['Daily','Weekly','Monthly','Yearly'] as const).map(x=><Chip p={p} key={x} label={x} on={repeat===x} onPress={()=>setRepeat(repeat===x?undefined:x)}/>)}</View>{time&&<><Label p={p}>Reminder before preferred time (minutes)</Label><View style={chips}>{[0,5,15,30,60].map(x=><Chip p={p} key={x} label={String(x)} on={reminder===x} onPress={()=>setReminder(reminder===x?undefined:x)}/>)}</View></>}</>}
 <Label p={p}>Duration (minutes)</Label><Field p={p} value={duration} onChangeText={x=>setDuration(x.replace(/[^0-9]/g,''))} placeholder="20"/>
 <Label p={p}>Life area</Label><View style={chips}>{areas.map(x=><Chip key={x} p={p} label={x} on={area===x} onPress={()=>setArea(area===x?undefined:x)}/>)}</View>
 <Label p={p}>Linked goal</Label><View style={chips}>{goals.map(g=><Chip key={g.id} p={p} label={g.title} on={goalId===g.id} onPress={()=>setGoalId(goalId===g.id?undefined:g.id)}/>)}{!goals.length&&<T p={p} v="bodyMd">Create a goal in Plan to link it.</T>}</View>
 <Label p={p}>Subtasks</Label>{subtasks.map((x,i)=><View key={i} style={row}><T p={p} v="bodyMd" style={{flex:1}}>{x.title}</T><RoundButton p={p} icon="close" label={'Remove '+x.title} onPress={()=>setSubtasks(xs=>xs.filter((_,j)=>j!==i))}/></View>)}
 <View style={row}><View style={{flex:1}}><Field p={p} value={step} onChangeText={setStep} placeholder="Add a step"/></View><RoundButton p={p} icon="add" label="Add subtask" onPress={()=>{if(step.trim()){setSubtasks(xs=>[...xs,{title:step.trim(),done:false}]);setStep('')}}}/></View>
 {task&&<Btn p={p} kind={confirm?'danger':'quiet'} label={confirm?'Confirm deletion':'Delete task'} onPress={()=>{if(!confirm)return setConfirm(true);setTasks(ts=>ts.filter(t=>t.id!==task.id));onClose()}}/>}
 </ScrollView><Btn p={p} label="Save task" disabled={!valid} onPress={save}/>
 </Sheet>;
}
