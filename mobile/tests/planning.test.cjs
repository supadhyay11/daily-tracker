const {test} = require('node:test');
const assert = require('node:assert/strict');
const {byGoal, dueLabel, dueKey} = require('../src/goals.ts');
const ts = require('typescript');
const fs = require('node:fs');

test('keeps local dates stable and reads legacy timestamps', () => {
  const due = new Date(2028,1,29).toISOString();
  assert.equal(dueKey({due}),'2028-02-29');
  assert.equal(dueKey({due:'2028-02-29'}),'2028-02-29');
  assert.equal(dueKey({}), '');
  const goal = {due, current:1, target:2};
  assert.equal(dueLabel(goal,'2028-02-29'), 'Due today');
  assert.match(dueLabel(goal,'2028-03-01'),/^Overdue/);
  assert.equal(dueLabel({...goal,current:2},'2028-03-01'),'Completed');
});

test('active goals sort by priority then date, with old goals defaulting to medium', () => {
  const high = {current:0,target:1,priority:'High'};
  const list = [{...high,current:1},{...high,priority:'Low'},{current:0,target:2},high,
    {...high,due:'2026-12-20'},{...high,due:'2026-12-14'}];
  assert.deepEqual([...list].sort(byGoal),[5,4,3,2,1,0].map(i=>list[i]));
});

async function runCalendar(sdk, enabled=true) {
  const state = [];
  const react = {useState: x=>[x,v=>state.push(v)],useReducer:()=>[0,()=>{}],useEffect:f=>f()};
  const modules = {react, 'react-native':{Platform:{OS:'ios'},AppState:{addEventListener(){}}},
    'expo-calendar':{EntityTypes:{EVENT:'event'},...sdk}};
  const source = fs.readFileSync(__dirname+'/../src/calendar.ts','utf8');
  const exports = {};
  new Function('require','exports',ts.transpileModule(source,{compilerOptions:{
    target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true
  }}).outputText)(id=>modules[id],exports);
  exports.useTodayMeetings(enabled,new Date(2026,2,8));
  await new Promise(resolve=>setImmediate(resolve));
  return state.at(-1);
}

test('reads multiple phone calendars across daylight saving, including all-day events', async()=>{
  const result = await runCalendar({
    requestCalendarPermissions:async()=>({status:'granted'}),
    getCalendars:async()=>[{id:'a',title:'Home'},{id:'b',title:'Work'}],
    listEvents:async(ids,start,end)=>{
      assert.deepEqual(ids,['a','b']);
      assert.equal(start.getDate(),8);
      assert.equal(end.getDate(),9);
      assert.equal(end.getHours(),0);
      return [{id:'1',calendarId:'b',startDate:new Date(2026,2,8,9),endDate:end,title:'Meeting'},
        {id:'2',calendarId:'a',startDate:start,endDate:end,allDay:true,title:'Birthday'},
        {id:'3',startDate:end,endDate:end,title:'Tomorrow'}];
    }
  });
  assert.deepEqual(result.map(e=>e.calendar),['Home','Work']);
  assert.equal(result[0].allDay,true);
});
test('disabled and denied calendars never query events', async()=>{
  let calls=0;
  const api={requestCalendarPermissions:async()=>{calls++;return {status:'denied'}},
    getCalendars:async()=>{calls++;return []}};
  await runCalendar(api,false);
  assert.equal(calls,0);
  assert.match(await runCalendar(api),/Allow calendar access/);
  assert.equal(calls,1);
});

const {timetable,daily,minute,clock}=require('../src/planning.ts');
test('daily planner excludes completed, paused and skipped activities and avoids overlapping events',()=>{
 const inputs=daily([{id:'task',title:'Task',date:'2026-12-14',minutes:60,priority:'High',done:false},
 {id:'finished',title:'Done',date:'2026-12-14',done:true}],
 [{id:'h',name:'Walk',days:[1],minutes:20},{id:'p',name:'Paused',days:[1],paused:true},{id:'s',name:'Skipped',days:[1]}],
 {done:[],skipped:['s']},'2026-12-14',1);
 assert.deepEqual(inputs.map(i=>i.id),['h','task','finished']);
 const plan=timetable(inputs,[{id:'a',title:'Busy',start:540,end:600},{id:'b',title:'Busy',start:570,end:630}],480,720,'Focus',1);
 assert.equal(plan.free,150);
 assert.equal(plan.slots.task,480);
 assert.equal(plan.slots.h,630);
 assert.equal(plan.slots.finished,undefined);
});
test('no time blocks when the planning window has ended or an activity cannot fit',()=>{
 const item={id:'x',title:'Big',kind:'Task',minutes:120,done:false};
 assert.deepEqual(timetable([item],[],800,600,'Balanced',1),{free:0,slots:{}});
 assert.deepEqual(timetable([item],[],480,540,'Balanced',1),{free:60,slots:{}});
});
test('recovery mode leaves larger gaps, explicit skips stay flexible',()=>{
 const items=['a','b','c'].map(id=>({id,title:id,kind:'Habit',minutes:10,done:false}));
 const result=timetable(items,[],480,600,'Recovery',0,['c']);
 assert.equal(result.slots.a,480);
 assert.equal(result.slots.b,515);
 assert.equal(result.slots.c,undefined);
 assert.equal(minute('12:30 AM'),30);assert.equal(clock(720),'12:00 PM');
});
test('repeating task generates exactly one next occurrence and resets subtasks',()=>{
 const {toggleTask,nextDate}=require('../src/planning.ts');
 assert.equal(nextDate('2027-01-31','Monthly'),'2027-02-28');
 assert.equal(nextDate('2028-02-29','Yearly'),'2029-02-28');
 const t={id:'t',title:'Renew',date:'2028-02-29',repeat:'Yearly',done:false,subtasks:[{title:'Review',done:true}]};
 let list=toggleTask([t],'t');
 assert.equal(list.length,2);assert.equal(list[1].date,'2029-02-28');
 assert.equal(list[1].subtasks[0].done,false);
 list=toggleTask(toggleTask(list,'t'),'t');assert.equal(list.length,2);
});
test('quantity completion is based on target and can be corrected',()=>{
 const {logHabit}=require('../src/planning.ts');const h={id:'r',target:10};
 let d=logHabit({done:[]},h,5);assert.deepEqual(d.done,[]);assert.equal(d.amounts.r,5);
 d=logHabit(d,h,10);assert.deepEqual(d.done,['r']);
 d=logHabit(d,h,9);assert.deepEqual(d.done,[]);
});
