import type { Habit,Task,DayState } from './data';
export type Mode='Balanced'|'Focus'|'Recovery';
export type Item={id:string;title:string;kind:'Habit'|'Task';minutes:number;preferred?:number;done:boolean;priority?:Task['priority']};
export type Busy={start:number;end:number;title:string;id:string};
export const areas=['Health','Family','Career','Growth','Friends','Play','Rest'] as const;
export type Area=typeof areas[number];
export const clock=(m:number)=> (Math.floor(m/60)%12||12)+':'+String(m%60).padStart(2,'0')+(m<720?' AM':' PM');
export function minute(t?:string){
 const m=t?.match(/^(\d{1,2}):(\d\d)\s*(AM|PM)$/i);
 return m && +m[1]>=1 && +m[1]<=12 && +m[2]<60 ? (+m[1]%12+(m[3].toUpperCase()==='PM'?12:0))*60+(+m[2]) : undefined;
}
export function daily(tasks:Task[],habits:Habit[],day:DayState,date:string,dow:number):Item[]{
 return [...habits.filter(h=>!h.paused&&h.days.includes(dow)&&!day.skipped?.includes(h.id)).map(h=>({id:h.id,title:h.name,kind:'Habit' as const,minutes:h.minutes||15,preferred:minute(h.time),done:day.done.includes(h.id)})),
 ...tasks.filter(t=>t.date===date).map(t=>({id:t.id,title:t.title,kind:'Task' as const,minutes:t.minutes||20,preferred:minute(t.time),done:t.done,priority:t.priority}))];
}
export function timetable(items:Item[],busy:Busy[],start:number,end:number,mode:Mode,energy:number,skip:string[]=[]){
 let cursor=start;
 const windows:{start:number;end:number}[]=[];
 for (const b of [...busy].sort((a,b)=>a.start-b.start)){
   if(!Number.isFinite(b.start)||!Number.isFinite(b.end)||b.end<=b.start||b.end<=cursor||b.start>=end) continue;
   if(b.start>cursor)windows.push({start:cursor,end:b.start});
   cursor=Math.max(cursor,b.end);
 }
 if(cursor<end)windows.push({start:cursor,end});
 const free=windows.reduce((n,w)=>n+w.end-w.start,0);
 const slots:Record<string,number>={};
 const gap=(mode==='Recovery'?15:5)+(energy===0?10:0);
 const rank=(x:Item)=> (x.kind==='Habit'?(mode==='Recovery'?0:mode==='Focus'?5:2):x.priority==='High'?1:x.priority==='Low'?4:3);
 const active=items.filter(x=>!x.done&&!skip.includes(x.id)&&Number.isFinite(x.minutes)&&x.minutes>0).sort((a,b)=>rank(a)-rank(b)||(a.preferred??1440)-(b.preferred??1440));
 for(const x of active){
   const fit=(w:typeof windows[number],min:number)=>Math.ceil(Math.max(w.start,min)/5)*5;
   const pref=x.preferred??0;
   let i=windows.findIndex(w=>fit(w,pref)+x.minutes<=w.end);
   let lower=pref;
   if(i<0){ lower=0;i=windows.findIndex(w=>fit(w,0)+x.minutes<=w.end); }
   if(i<0)continue;
   const w=windows[i],at=fit(w,lower);
   slots[x.id]=at;
   windows.splice(i,1,...[{start:w.start,end:at-gap},{start:at+x.minutes+gap,end:w.end}].filter(t=>t.end>t.start));
 }
 return {free,slots};
}

export function nextDate(key:string,repeat:NonNullable<Task['repeat']>):string{
 const [y,m,d]=key.split('-').map(Number);
 const date=new Date(y,m-1,d,12);
 if(repeat==='Daily'||repeat==='Weekly')date.setDate(date.getDate()+(repeat==='Daily'?1:7));
 else {
 const month=m-1+(repeat==='Monthly'?1:12);
 const last=new Date(y,month+1,0,12).getDate();
 date.setFullYear(y,month,Math.min(d,last));
 }
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
export function toggleTask(tasks:Task[],id:string):Task[]{
 const t=tasks.find(x=>x.id===id);
 if(!t)return tasks;
 const list=tasks.map(x=>x.id===id?{...x,done:!x.done}:x);
 if(t.done||!t.repeat||!t.date)return list;
 const series=t.seriesId??t.id,date=nextDate(t.date,t.repeat);
 if(list.some(x=>(x.seriesId??x.id)===series&&x.date===date))return list;
 const nextId=series+'_'+date;
 return [...list,{...t,id:nextId,seriesId:series,date,done:false,subtasks:t.subtasks?.map(x=>({...x,done:false}))}];
}
export function logHabit(day:DayState,habit:Habit,amount:number):DayState{
 const target=habit.target??1;
 const done=amount>=target;
 return {...day,amounts:{...day.amounts,[habit.id]:amount},done:done?[...new Set([...day.done,habit.id])]:day.done.filter(x=>x!==habit.id)};
}
