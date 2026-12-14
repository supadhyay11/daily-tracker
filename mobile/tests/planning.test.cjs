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
