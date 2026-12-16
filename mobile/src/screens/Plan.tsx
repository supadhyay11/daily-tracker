import {TasksTab} from "./Tasks";
import {areas,clock,toggleTask,logHabit,daily,minute,timetable} from "../planning";
import {readActivity} from "../activity";
import { DatePicker } from "../components/DatePicker";
import { byGoal, dueKey, dueLabel, priorities } from "../goals";
import React, { useState } from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import {
  Btn,
  Card,
  Chip,
  DayDot,
  Field,
  Icon,
  Label,
  Pill,
  RoundButton,
  Seg,
  Sheet,
  T,
} from "../components/ui";
import {
  DAY_LETTERS, emptyDay, WEEKDAYS,
  Goal,
  Habit,
  Task,
  ALL_DAYS,
  daysLabel,
  keyToDate,
  uid,
} from "../data";
import { fmtTime, useTodayMeetings } from "../calendar";
import { dayKey } from "../storage";
import { useStore } from "../store";
import { FREE_HABIT_LIMIT } from "../features";
import { Palette, radius, space } from "../theme";

type Tab = "habits" | "tasks" | "goals" | "calendar";
const TIMES = [
  "",
  "7:00 AM",
  "7:45 AM",
  "8:00 AM",
  "12:00 PM",
  "6:00 PM",
  "9:00 PM",
  "10:00 PM",
];

export function PlanScreen({
  p,
  onPaywall, initialTab="tasks", openCreate=false, onCreated,
}: {
  p: Palette;
  onPaywall: () => void; initialTab?: Tab; openCreate?:boolean; onCreated?:()=>void;
}) {
  const { habits, plus } = useStore();
  const [limit, setLimit] = useState(false);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [sheet, setSheet] = useState<null | "habit" | "goal">(null);
  const [detailHabit,setDetailHabit]=useState<string>();
  const [detailGoal,setDetailGoal]=useState<string>();
  const currentHabit=habits.find(h=>h.id===detailHabit);
  const currentGoal=useStore().goals.find(g=>g.id===detailGoal);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [editGoal, setEditGoal] = useState<Goal>();
  const addLabel =
    tab === "habits" ? "Add habit" : tab === "tasks" ? "Add task" : "Add goal";
  const [taskFocus, setTaskFocus] = useState(0);

  const onAdd = () => {
    if (tab === "habits") {
      if (!plus && habits.length >= FREE_HABIT_LIMIT) return setLimit(true);
      setEditing(null);
      setSheet("habit");
    } else if (tab === "goals") setSheet("goal");
    else setTaskFocus((n) => n + 1);
  };

  React.useEffect(()=>{if(openCreate){onAdd();onCreated?.()}},[]);
  return (
    <ScrollView
      contentContainerStyle={{
        padding: space.md,
        paddingTop: space.lg,
        paddingBottom: 28,
        gap: space.md,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View><Label p={p}>PLAN & ORGANIZE</Label><T p={p} v="headlineLg">Plan</T></View>
        {tab !== "calendar" && (
          <Pill p={p} icon="add" label={addLabel} onPress={onAdd} />
        )}
      </View>
      <Seg
        p={p}
        value={tab}
        onChange={(v) => setTab(v as Tab)}
        options={[
          { id: "tasks", label: "Tasks" },
          { id: "habits", label: "Habits" },
          { id: "goals", label: "Goals" },
          { id: "calendar", label: "Calendar" },
        ]}
      />
      {tab === "habits" && (
        <HabitsTab
          p={p}
          onEdit={(h) => setDetailHabit(h.id)}
        />
      )}
      {tab === "tasks" && <TasksTab p={p} focusSignal={taskFocus} />}
      {tab === "goals" && <GoalsTab p={p} edit={g => setDetailGoal(g.id)} />}
      {tab === "calendar" && <CalendarTab p={p} />}
      {currentHabit&&<HabitDetail p={p} habit={currentHabit} onClose={()=>setDetailHabit(undefined)} onEdit={()=>{setDetailHabit(undefined);setEditing(currentHabit);setSheet("habit")}}/>}
      {currentGoal&&<GoalDetail p={p} goal={currentGoal} onClose={()=>setDetailGoal(undefined)} onEdit={()=>{setDetailGoal(undefined);setEditGoal(currentGoal);setSheet("goal")}}/>}
      <HabitSheet
        p={p}
        visible={sheet === "habit"}
        habit={editing}
        onClose={() => setSheet(null)}
      />
      {sheet === "goal" && <GoalSheet p={p} goal={editGoal}
        onClose={() => { setSheet(null); setEditGoal(undefined); }} />}
      <Sheet
        p={p}
        visible={limit}
        onClose={() => setLimit(false)}
        title="You have 5 habits"
      >
        <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
          The free plan includes up to 5 habits. Antwise Plus unlocks unlimited
          habits, full insights and history beyond 30 days.
        </T>
        <Btn
          p={p}
          label="See Antwise Plus"
          onPress={() => {
            setLimit(false);
            onPaywall();
          }}
        />
        <Btn
          p={p}
          kind="quiet"
          label="Not now"
          onPress={() => setLimit(false)}
        />
      </Sheet>
    </ScrollView>
  );
}

function HabitsTab({ p, onEdit }: { p: Palette; onEdit: (h: Habit) => void }) {
  const { habits, days, setDays } = useStore();
  const [offset, setOffset] = useState(0);
  const start = new Date();
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) + offset * 7);
  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
  const count = dates.reduce(
    (n, d) =>
      n + habits.filter((h) => days[dayKey(d)]?.done.includes(h.id)).length,
    0,
  );
  if (!habits.length)
    return (
      <Empty
        p={p}
        icon="checklist"
        title="Small things add up"
        body="Start with one habit that matters to you."
      />
    );
  return (
    <>
      <T p={p} v="headlineMd">
        Small things add up
      </T>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <RoundButton
          p={p}
          icon="chevron-left"
          label="Previous week"
          onPress={() => setOffset((x) => x - 1)}
        />
        <T p={p} v="titleMd">
          {dates[0].toLocaleDateString([], { month: "short", day: "numeric" })}{" "}
          –{" "}
          {dates[6].toLocaleDateString([], { month: "short", day: "numeric" })}
        </T>
        <RoundButton
          p={p}
          icon="chevron-right"
          label="Next week"
          onPress={() => setOffset((x) => x + 1)}
        />
      </View>
      <Card p={p} tone="primary"><T p={p} v="titleLg">{count} check-ins this week</T><Label p={p}>A steady rhythm, one day at a time.</Label></Card>
      {habits.map(h=><Card key={h.id} p={p} style={{gap:10}}>
        <Pressable onPress={()=>onEdit(h)} style={{flexDirection:'row',alignItems:'center',gap:10,minHeight:44}}>
          <View style={{width:44,height:44,backgroundColor:h.color??p.primaryContainer,borderRadius:14,alignItems:'center',justifyContent:'center'}}><Icon name="spa" color={h.color?"#FFFFFF":p.primary}/></View>
          <View style={{flex:1}}><T p={p} v="titleLg">{h.name}</T><Label p={p}>{h.paused?'Paused':daysLabel(h.days)} · {h.time||'Flexible'}{h.minutes?' · '+h.minutes+' min':''}{h.kind==='break'?' · Break habit':''}</Label>{h.unit&&<Label p={p}>{days[dayKey()]?.amounts?.[h.id]??(days[dayKey()]?.done.includes(h.id)?h.target??1:0)} / {h.target??1} {h.unit}</Label>}</View>
          <Icon name="chevron-right" color={p.primary}/>
        </Pressable>
        <View style={{flexDirection:'row'}}>{dates.map(d=>{
          const key=dayKey(d), record=days[key], done=!!record?.done.includes(h.id),skip=!!record?.skipped?.includes(h.id),planned=h.days.includes(d.getDay()),future=key>dayKey();
          return <Pressable key={key} disabled={future||(!planned&&!done)||!!h.paused||skip} accessibilityRole="checkbox" accessibilityLabel={h.name+' '+key} accessibilityState={{checked:done}} style={{flex:1,alignItems:'center',gap:6,minHeight:48}} onPress={()=>setDays(ds=>{const old=ds[key]??emptyDay;return {...ds,[key]:logHabit(old,h,done?0:h.target??1)}})}>
          <Label p={p}>{DAY_LETTERS[d.getDay()]}</Label><Icon name={done?'check-circle':skip||!planned?'remove':'radio-button-unchecked'} color={done?p.primary:p.outline} size={24}/></Pressable>
        })}</View>
      </Card>)}
      <T p={p} v="labelSm" color={p.onSurfaceVariant}>
        ✓ Done ○ Planned – Rest
      </T>
      <Card p={p} tone="primary" style={{ gap: 6 }}>
        <T p={p} v="titleLg">
          Your rhythm
        </T>
        <T p={p} v="bodyMd">
          {count
            ? "You showed up " + count + " times this week."
            : "A fresh week to find your rhythm."}
        </T>
      </Card>
    </>
  );
}

function CalendarTab({ p }: { p: Palette }) {
  const [date, setDate] = useState(() => new Date());
  const { settings, tasks, habits, goals, days } = useStore();
  const { meetings, demo, notice } = useTodayMeetings(settings.calendar, date);
  const key = dayKey(date);
  const [week,setWeek]=useState(false);
  const deadlines = goals.filter(g => dueKey(g) === key).sort(byGoal);
  const offset=(d:Date)=>dayKey(d)===key?d.getHours()*60+d.getMinutes():d<keyToDate(key)?0:1440;
  const timeline=[...meetings.map(m=>({id:m.id,title:m.title,at:m.allDay?-1:offset(m.start),type:'Calendar',desc:m.calendar??'Device calendar',done:false})),...daily(tasks,habits,days[key]??emptyDay,key,date.getDay()).map(x=>({id:x.id,title:x.title,at:days[key]?.slots?.[x.id]??x.preferred??1440,type:x.kind,desc:x.kind+' · '+x.minutes+' min',done:x.done}))].sort((a,b)=>a.at-b.at);
  const shift = (n: number) =>
    setDate((d) => {
      const x = new Date(d);
      x.setDate(x.getDate() + n);
      return x;
    });
  return (
    <>
      <T p={p} v="headlineMd">
        Your schedule
      </T>
      <Seg p={p} value={week?'week':'day'} onChange={v=>setWeek(v==='week')} options={[{id:'day',label:'Day'},{id:'week',label:'Week'}]}/>
      {week&&<Card p={p} style={{gap:6}}>{Array.from({length:7},(_,i)=>{const d=new Date(date);d.setDate(d.getDate()-((d.getDay()+6)%7)+i);const k=dayKey(d);return <Pressable key={k} style={{minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}} onPress={()=>{setDate(d);setWeek(false)}}><T p={p} v="titleMd">{d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}</T><Label p={p}>{tasks.filter(t=>t.date===k).length} tasks · {habits.filter(h=>!h.paused&&h.days.includes(d.getDay())).length} habits</Label></Pressable>})}<Label p={p}>Choose a day to see its device calendar events.</Label></Card>}
      <DatePicker p={p} value={key} change={k=>setDate(keyToDate(k))}/>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <RoundButton
          p={p}
          icon="chevron-left"
          label="Previous day"
          onPress={() => shift(-1)}
        />
        <T p={p} v="titleMd">
          {date.toLocaleDateString([], {
            weekday: "short",
            month: "short",
            day: "numeric",
          })}
        </T>
        <RoundButton
          p={p}
          icon="chevron-right"
          label="Next day"
          onPress={() => shift(1)}
        />
      </View>
      <Card p={p} style={{gap:10}}>
        <T p={p} v="titleLg">Day timeline {demo&&settings.calendar?'· Preview':''}</T>
        {notice&&<Label p={p}>{notice}</Label>}
        {!settings.calendar&&<Label p={p}>Device calendar is off. Turn it on in Profile.</Label>}
        {timeline.map(e=><View key={e.id} style={{flexDirection:'row',alignItems:'center',gap:10,minHeight:56}}>
          <View style={{width:76}}><T p={p} v="labelMd" color={p.onSurfaceVariant}>{e.at===-1?'All day':e.at>=1440?'Flexible':clock(e.at)}</T></View>
          <View style={{flex:1,padding:12,borderRadius:14,backgroundColor:e.type==='Calendar'?p.primaryContainer:e.type==='Habit'?(p.dark?'#223326':'#E4EFE5'):p.surfaceLow,flexDirection:'row',alignItems:'center',gap:8}}><View style={{flex:1,gap:4}}><T p={p} v="titleMd">{e.title}</T><Label p={p}>{e.desc}</Label></View><Icon name={e.done?'check-circle':e.type==='Calendar'?'event':e.type==='Habit'?'spa':'schedule'} color={e.type==='Habit'?(p.dark?'#ADCFB0':'#47654C'):p.primary}/></View>
        </View>)}
        {!timeline.length&&<T p={p} v="bodyMd" color={p.onSurfaceVariant}>Nothing scheduled. Add a task or habit to get started.</T>}
      </Card>
      {deadlines.length>0&&<Card p={p} style={{gap:8}}><T p={p} v="titleLg">Goal deadlines</T>{deadlines.map(g=><T key={g.id} p={p} v="bodyMd">{g.current>=g.target?'✓':'Due'} · {g.title}</T>)}</Card>}

    </>
  );
}

function HabitSheet({
  p,
  visible,
  habit,
  onClose,
}: {
  p: Palette;
  visible: boolean;
  habit: Habit | null;
  onClose: () => void;
}) {
  const { setHabits,goals,setGoals } = useStore();
  const [name, setName] = useState("");
  const [days, setDays] = useState<number[]>(ALL_DAYS);
  const [time, setTime] = useState("");
  const [kind,setKind]=useState<Habit["kind"]>("build");
  const [target,setTarget]=useState("1");
  const [unit,setUnit]=useState("");
  const [linked,setLinked]=useState<string>();
  const [color,setColor]=useState<string>();
  const [minutes,setMinutes]=useState("15");
  const [area,setArea]=useState<Habit["area"]>();
  const [confirm,setConfirm]=useState(false);
  const [key, setKey] = useState("");
  const sig = visible ? (habit?.id ?? "new") : "";
  if (sig !== key) {
    setKey(sig);
    if (visible) {
      setName(habit?.name ?? "");
      setDays(habit?.days ?? ALL_DAYS);
      setTime(habit?.time ?? "");
      setMinutes(String(habit?.minutes??15));setArea(habit?.area);setConfirm(false);setKind(habit?.kind??"build");setTarget(String(habit?.target??1));setUnit(habit?.unit??"");setColor(habit?.color);setLinked(habit?goals.find(g=>g.habitId===habit.id)?.id:undefined);
    }
  }
  const save = () => {
    const n = name.trim();
    if (!n || !days.length) return;
    const next: Habit = {
      ...habit, id: habit?.id ?? uid(),
      name: n,
      days,
      time: time || undefined,
      minutes: +minutes, area, kind,target:unit.trim()?+target:1,unit:unit.trim()||undefined,color,
    };
    setHabits((hs) =>
      habit ? hs.map((x) => (x.id === habit.id ? next : x)) : [...hs, next],
    );
    setGoals(gs=>gs.map(g=>g.id===linked?{...g,habitId:next.id}:g.habitId===next.id?{...g,habitId:undefined}:g));
    onClose();
  };
  return (
    <Sheet
      p={p}
      visible={visible}
      onClose={onClose}
      title={habit ? "Edit habit" : "New habit"}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:12}}>
      <View style={{ gap: space.xs }}>
        <Label p={p}>Habit type</Label><Seg p={p} value={kind??"build"} options={[{id:"build",label:"Build a habit"},{id:"break",label:"Break a habit"}]} onChange={v=>setKind(v as Habit["kind"])}/>
        <Label p={p}>Habit name</Label>
        <Field
          p={p}
          value={name}
          onChangeText={setName}
          placeholder="Evening journal"
        />
      </View>
      <View style={{ gap: space.xs }}>
        <Label p={p}>Schedule</Label>
        <View style={{flexDirection:'row',gap:6}}><Chip p={p} label="Daily" on={days.length===7} onPress={()=>setDays(ALL_DAYS)}/><Chip p={p} label="Weekdays" on={days.length===5&&WEEKDAYS.every(d=>days.includes(d))} onPress={()=>setDays(WEEKDAYS)}/></View>
        <View style={{ flexDirection: "row", gap: space.sm }}>
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <DayDot
              key={d}
              p={p}
              letter={DAY_LETTERS[d]}
              on={days.includes(d)}
              label={`Day ${d}`}
              onPress={() =>
                setDays((ds) =>
                  ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d],
                )
              }
            />
          ))}
        </View>
      </View>
      <View style={{ gap: space.xs }}>
        <Label p={p}>Preferred time / reminder (optional)</Label>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.xs }}>
          {TIMES.map((t) => (
            <Chip
              key={t || "none"}
              p={p}
              label={t || "None"}
              on={time === t}
              onPress={() => setTime(t)}
            />
          ))}
        </View>
      </View>
      <Label p={p}>Color</Label><View style={{flexDirection:'row',gap:10}}>{['#5856D6','#47654C','#985543','#6451A5','#7E5700'].map((c,i)=><Pressable key={c} accessibilityRole="button" accessibilityLabel={['Indigo','Sage','Peach','Lavender','Amber'][i]} accessibilityState={{selected:color===c}} onPress={()=>setColor(c)} style={{width:44,height:44,borderRadius:22,backgroundColor:c,borderWidth:color===c?3:0,borderColor:p.onSurface,alignItems:'center',justifyContent:'center'}}>{color===c&&<Icon name="check" color="#FFFFFF"/>}</Pressable>)}</View>
      <Label p={p}>Tracking goal (optional quantity)</Label><Field p={p} value={unit} onChangeText={setUnit} placeholder="Unit e.g. pages, steps, glasses"/>
      {!!unit.trim()&&<Field p={p} value={target} onChangeText={x=>setTarget(x.replace(/[^0-9.]/g,""))} placeholder="Target"/>}
      <Label p={p}>Linked goal</Label><View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{goals.map(g=><Chip key={g.id} p={p} label={g.title} on={linked===g.id} onPress={()=>setLinked(linked===g.id?undefined:g.id)}/>)}</View>
      <Label p={p}>Duration (minutes)</Label><Field p={p} value={minutes} onChangeText={x=>setMinutes(x.replace(/[^0-9]/g,""))}/>
      <Label p={p}>Life area</Label><View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{areas.map(x=><Chip key={x} p={p} label={x} on={area===x} onPress={()=>setArea(area===x?undefined:x)}/>)}</View>
      </ScrollView>
      <Btn
        p={p}
        label="Save habit"
        onPress={save}
        disabled={!name.trim() || !days.length || +minutes<1 || +minutes>720 || (!!unit.trim()&&(!Number.isFinite(+target)||+target<=0))}
      />
      {habit ? (
        <Btn
          p={p}
          kind="quiet"
          label={confirm?"Confirm deletion":"Delete habit"}
          onPress={() => {
            if(!confirm)return setConfirm(true);
            setHabits((hs) => hs.filter((x) => x.id !== habit.id));
            onClose();
          }}
        />
      ) : null}
    </Sheet>
  );
}

const weekKeys = () => {
  const out: string[] = [];
  const d = new Date();
  for (let i = 0; i < 7; i++) {
    const x = new Date(d);
    x.setDate(d.getDate() + i);
    out.push(dayKey(x));
  }
  return out;
};

function dayHeading(k: string, i: number) {
  const d = keyToDate(k);
  const s = d.toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  return i === 0 ? `Today · ${s}` : i === 1 ? `Tomorrow · ${s}` : s;
}

function GoalsTab({ p, edit }: { p: Palette; edit: (g: Goal) => void }) {
  const { goals, setGoals, habits, tasks, setTasks } = useStore();
  if (!goals.length)
    return (
      <Empty
        p={p}
        icon="flag"
        title="No goals yet"
        body="Set a goal with a target number, like 12 books this year."
      />
    );
  return (
    <>
      {[...goals].sort(byGoal).map((g) => {
        const pct = Math.min(1, g.current / Math.max(1, g.target));
        const habit = habits.find((h) => h.id === g.habitId);
        const next = tasks
          .filter((t) => t.goalId === g.id && !t.done)
          .sort((a, b) => a.date.localeCompare(b.date));
        return (
          <Card key={g.id} p={p} style={{ gap: space.sm }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                gap: space.sm,
              }}
            >
              <T p={p} v="titleLg" style={{ flex: 1 }}>
                {g.title}
              </T>
              <RoundButton p={p} icon="chevron-right" label={`View ${g.title}`} onPress={() => edit(g)} />
            </View>
            <T p={p} v="labelMd" color={g.priority === "High" ? p.primary : p.onSurfaceVariant}>
              {g.area?g.area+" · ":""}{g.priority ?? "Medium"} priority · {dueLabel(g, dayKey())}
            </T>
            <T p={p} v="bodyMd">{g.current} of {g.target} · {Math.round(pct * 100)}%</T>
            <View
              style={{
                height: 8,
                borderRadius: 4,
                backgroundColor: p.outlineVariant,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  width: `${pct * 100}%`,
                  height: 8,
                  backgroundColor: p.primary,
                  borderRadius: 4,
                }}
              />
            </View>
            <View style={{ gap: 6 }}>
              {next.slice(0, 3).map((t) => (
                <Pressable
                  key={t.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: false }}
                  onPress={() =>
                    setTasks((ts) =>
                      toggleTask(ts,t.id),
                    )
                  }
                  style={{
                    flexDirection: "row",
                    gap: 8,
                    alignItems: "center",
                    minHeight: 44,
                  }}
                >
                  <Icon name="radio-button-unchecked" color={p.primary} />
                  <T p={p} v="bodyMd" style={{ flex: 1 }}>
                    {t.title}
                  </T>
                </Pressable>
              ))}
            </View>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              {habit ? (
                <View style={{ flex: 1, gap: 4 }}>
                  <T p={p} v="labelSm" color={p.onSurfaceVariant}>
                    CONNECTED HABIT
                  </T>
                  <T p={p} v="labelMd">
                    {habit.name}
                  </T>
                </View>
              ) : (
                <View />
              )}
              <View style={{ flexDirection: "row", gap: space.xs }}>
                <Chip
                  p={p}
                  small
                  label="−1"
                  onPress={() =>
                    setGoals((gs) =>
                      gs.map((x) =>
                        x.id === g.id
                          ? { ...x, current: Math.max(0, x.current - 1) }
                          : x,
                      ),
                    )
                  }
                />
                <Chip
                  p={p}
                  small
                  label={g.current >= g.target ? "Done" : g.target === 1 ? "Complete" : "Log +1"}
                  on
                  onPress={() =>
                    setGoals((gs) =>
                      gs.map((x) =>
                        x.id === g.id && x.current < x.target ? { ...x, current: Math.min(x.target, x.current + 1) } : x,
                      ),
                    )
                  }
                />
              </View>
            </View>
          </Card>
        );
      })}
    </>
  );
}

function GoalSheet({p, goal, onClose}: {p: Palette; goal?: Goal; onClose: () => void}) {
  const { setGoals, habits, setTasks } = useStore();
  const [title, setTitle] = useState(goal?.title ?? "");
  const [target, setTarget] = useState(String(goal?.target ?? 1));
  const [current, setCurrent] = useState(String(goal?.current ?? 0));
  const [due, setDue] = useState(goal ? dueKey(goal) : "");
  const [priority, setPriority] = useState(goal?.priority ?? "Medium");
  const [habitId, setHabitId] = useState(goal?.habitId);
  const [step, setStep] = useState("");
  const [area,setArea]=useState(goal?.area);
  const [why,setWhy]=useState(goal?.why??"");
  const [milestones,setMilestones]=useState(goal?.milestones??[]);
  const [milestone,setMilestone]=useState("");
  const [confirm, setConfirm] = useState(false);
  const valid = title.trim() && Number.isSafeInteger(+target) && +target > 0 &&
    current !== "" && Number.isSafeInteger(+current) && +current >= 0;
  const save = () => {
    if (!valid) return;
    const g: Goal = { ...goal, id: goal?.id ?? uid(), title: title.trim(), target: +target,
      current: +current, due: due || undefined, priority, habitId, area, why, milestones:milestone.trim()?[...milestones,{title:milestone.trim(),done:false}]:milestones };
    setGoals(gs => goal ? gs.map(x => x.id === g.id ? g : x) : [...gs,g]);
    if (step.trim()) {
      const task = { id: uid(), title: step.trim(), done: false, date: dayKey(), goalId: g.id };
      setTasks(ts => [...ts,task]);
    }
    onClose();
  };
  return (
    <Sheet p={p} visible onClose={onClose} title={goal ? "Edit goal" : "New goal"}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:space.md}}>
      <View style={{ gap: space.xs }}>
        <Label p={p}>Goal</Label>
        <Field
          p={p}
          value={title}
          onChangeText={setTitle}
          placeholder="Read 12 books this year"
        />
      </View>
      <View style={{gap:6}}>
        <Label p={p}>Life area</Label><View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{areas.map(x=><Chip key={x} p={p} label={x} on={area===x} onPress={()=>setArea(area===x?undefined:x)}/>)}</View>
        <Label p={p}>Priority</Label>
        <View style={{flexDirection:"row",flexWrap:"wrap",gap:6}}>
          {priorities.map(x => <Chip key={x} p={p} label={x} on={priority===x} onPress={() => setPriority(x)}/>)}
        </View>
      </View>
      <View style={{gap:6}}>
        <Label p={p}>Target date (optional)</Label>
        <DatePicker p={p} value={due} change={setDue} optional/>
      </View>
      <View style={{flexDirection:"row",gap:12}}>
        <View style={{flex:1,gap:6}}>
          <Label p={p}>Progress</Label>
          <Field p={p} value={current} onChangeText={x => setCurrent(x.replace(/[^0-9]/g, ""))}/>
        </View>
        <View style={{flex:1,gap:6}}>
          <Label p={p}>Target</Label>
          <Field p={p} value={target} onChangeText={x => setTarget(x.replace(/[^0-9]/g, ""))}/>
        </View>
      </View>
      <Label p={p}>Milestones</Label>{milestones.map((m,i)=><View key={i} style={{flexDirection:'row',alignItems:'center',gap:8}}><T p={p} v="bodyMd" style={{flex:1}}>{m.title}</T><RoundButton p={p} icon="close" label={'Remove '+m.title} onPress={()=>setMilestones(ms=>ms.filter((_,j)=>i!==j))}/></View>)}
      <View style={{flexDirection:'row',alignItems:'center',gap:8}}><View style={{flex:1}}><Field p={p} value={milestone} onChangeText={setMilestone} placeholder="Add a milestone"/></View><RoundButton p={p} icon="add" label="Add milestone" onPress={()=>{if(milestone.trim()){setMilestones(ms=>[...ms,{title:milestone.trim(),done:false}]);setMilestone("")}}}/></View>
      <Label p={p}>Why this matters</Label><Field p={p} multiline value={why} onChangeText={setWhy} placeholder="Your personal reason"/>
      <T p={p} v="bodyMd" color={p.onSurfaceVariant}>Use 1 for a one-time goal or 100 to track a percentage.</T>
      <View style={{gap:6}}>
        <Label p={p}>Add a task for today (optional)</Label>
        <Field p={p} value={step} onChangeText={setStep} placeholder="Read the first chapter"/>
      </View>
      {habits.length > 0 && (
        <View style={{ gap: space.xs }}>
          <Label p={p}>Linked habit (optional)</Label>
          <View
            style={{ flexDirection: "row", flexWrap: "wrap", gap: space.xs }}
          >
            {habits.map((h) => (
              <Chip
                key={h.id}
                p={p}
                label={h.name}
                on={habitId === h.id}
                onPress={() => setHabitId(habitId === h.id ? undefined : h.id)}
              />
            ))}
          </View>
        </View>
      )}
      {goal && (confirm ? <>
        <Label p={p}>Remove this goal? Its tasks will stay in your plan.</Label>
        <Btn p={p} label="Confirm removal" onPress={() => {
          setTasks(ts => ts.map(t => t.goalId===goal.id ? {...t,goalId:undefined} : t));
          setGoals(gs => gs.filter(g => g.id!==goal.id));
          onClose();
        }}/>
        <Btn p={p} kind="quiet" label="Keep goal" onPress={() => setConfirm(false)}/>
      </> : <Btn p={p} kind="quiet" label="Remove goal" onPress={() => setConfirm(true)}/>)}
      </ScrollView>
      <Btn p={p} label="Save goal" onPress={save} disabled={!valid}/>
    </Sheet>
  );
}

export function Empty({
  p,
  icon,
  title,
  body,
}: {
  p: Palette;
  icon: React.ComponentProps<typeof Icon>["name"];
  title: string;
  body: string;
}) {
  return (
    <Card
      p={p}
      style={{ alignItems: "center", gap: space.sm, padding: space.lg }}
    >
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: radius.full,
          backgroundColor: p.primaryContainer,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name={icon} size={28} color={p.primary} />
      </View>
      <T p={p} v="headlineMd">
        {title}
      </T>
      <T
        p={p}
        v="bodyMd"
        color={p.onSurfaceVariant}
        style={{ textAlign: "center" }}
      >
        {body}
      </T>
    </Card>
  );
}

function HabitDetail({p,habit:h,onClose,onEdit}:{p:Palette;habit:Habit;onClose:()=>void;onEdit:()=>void}){
 const {days,today,setToday,setHabits,todayKey}=useStore();
 const now=keyToDate(todayKey);const count=now.getDate();const dates=Array.from({length:count},(_,i)=>new Date(now.getFullYear(),now.getMonth(),i+1));
 const logged=dates.filter(d=>days[dayKey(d)]?.done.includes(h.id));
 const eligible=dates.filter(d=>h.days.includes(d.getDay())&&!days[dayKey(d)]?.skipped?.includes(h.id));
 const skipped=!!today.skipped?.includes(h.id);
 const [amount,setAmount]=useState(String(today.amounts?.[h.id]??(today.done.includes(h.id)?h.target??1:0)));
 const [healthStatus,setHealthStatus]=useState("");
 const [checking,setChecking]=useState(false);
 return <Sheet p={p} visible onClose={onClose} title="Habit insights">
 <ScrollView contentContainerStyle={{gap:14}}>
 <Card p={p} tone="primary" style={{gap:8}}><Icon name="spa" size={34} color={p.primary}/><T p={p} v="headlineLg">{h.name}</T><Label p={p}>{daysLabel(h.days)} · {h.time||'Flexible'}</Label>
 <T p={p} v="headlineLg" color={p.primary}>{eligible.length?Math.round(logged.filter(d=>eligible.some(e=>dayKey(e)===dayKey(d))).length/eligible.length*100):0}%</T><Label p={p}>Consistency this month · {logged.length} check-ins</Label></Card>
 <T p={p} v="headlineMd">{now.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</T>
 <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{dates.map(d=><View key={dayKey(d)} style={{width:'12%',height:36,borderRadius:8,backgroundColor:days[dayKey(d)]?.done.includes(h.id)?p.primary:p.surfaceLow,alignItems:'center',justifyContent:'center'}}><T p={p} v="labelMd" color={days[dayKey(d)]?.done.includes(h.id)?p.onPrimary:p.onSurface}>{d.getDate()}</T></View>)}</View>
 {h.unit&&<Card p={p} style={{gap:8}}><Label p={p}>Today's quantity · target {h.target??1} {h.unit}</Label><Field p={p} value={amount} onChangeText={v=>setAmount(v.replace(/[^0-9.]/g,""))}/><Btn p={p} label="Save quantity" disabled={!amount||!Number.isFinite(+amount)||+amount<0||h.paused||skipped||!h.days.includes(now.getDay())} onPress={()=>setToday(d=>logHabit(d,h,+amount))}/>{h.unit.toLowerCase()==='steps'&&Platform.OS!=='web'&&<><Btn p={p} kind="secondary" label={checking?'Checking steps…':'Check device steps'} disabled={checking} onPress={async()=>{setChecking(true);try{const d=new Date();d.setHours(0,0,0,0);const v=await readActivity(true,d,new Date());setHealthStatus(v.steps==null?'No step reading available.':v.steps.toLocaleString()+' steps on device today. Log your own quantity if you wish.');}catch{setHealthStatus('Health access is unavailable.')}finally{setChecking(false)}}}/><Label p={p}>{healthStatus||'Device readings remain private; no imported numeric health data is saved to your account.'}</Label></>}</Card>}
 <T p={p} v="headlineMd">Recent log</T>{logged.slice(-5).reverse().map(d=><T key={dayKey(d)} p={p} v="bodyMd">✓ {dayKey(d)}</T>)}{!logged.length&&<Label p={p}>Your check-ins will appear here.</Label>}
 <Btn p={p} kind="secondary" label={h.paused?'Resume habit':'Pause habit'} onPress={()=>setHabits(hs=>hs.map(x=>x.id===h.id?{...x,paused:!x.paused}:x))}/>
 <Btn p={p} kind="secondary" label={skipped?'Include today':'Skip today'} disabled={!h.days.includes(now.getDay())||today.done.includes(h.id)} onPress={()=>setToday(d=>({...d,skipped:skipped?(d.skipped??[]).filter(id=>id!==h.id):[...(d.skipped??[]),h.id]}))}/>
 </ScrollView><Btn p={p} label="Edit habit" onPress={onEdit}/>
 </Sheet>
}
function GoalDetail({p,goal:g,onClose,onEdit}:{p:Palette;goal:Goal;onClose:()=>void;onEdit:()=>void}){
 const {setGoals,tasks,habits,todayKey}=useStore();
 const habit=habits.find(h=>h.id===g.habitId);
 return <Sheet p={p} visible onClose={onClose} title="Goal detail"><ScrollView contentContainerStyle={{gap:14}}>
 <Card p={p} tone="primary" style={{gap:8}}><T p={p} v="headlineLg" color={p.primary}>{Math.min(100,Math.round(g.current/Math.max(g.target,1)*100))}%</T><Label p={p}>{g.area||'Personal'} · {dueLabel(g,todayKey)} · {g.priority??'Medium'} priority</Label><T p={p} v="headlineLg">{g.title}</T></Card>
 <T p={p} v="headlineMd">Milestones</T><Label p={p}>{g.milestones?.filter(m=>m.done).length??0} of {g.milestones?.length??0}</Label>
 {g.milestones?.map((m,i)=><Pressable key={i} accessibilityRole="checkbox" accessibilityState={{checked:m.done}} style={{flexDirection:'row',alignItems:'center',minHeight:44,gap:10}} onPress={()=>setGoals(gs=>gs.map(x=>x.id===g.id?{...x,milestones:x.milestones?.map((v,j)=>i===j?{...v,done:!v.done}:v)}:x))}><Icon name={m.done?'check-circle':'radio-button-unchecked'} color={p.primary}/><T p={p} v="bodyMd" style={{flex:1}}>{m.title}</T></Pressable>)}
 <T p={p} v="headlineMd">Supporting routine</T><Card p={p} style={{gap:8}}>{habit&&<T p={p} v="titleMd">{habit.name} · Habit</T>}{tasks.filter(t=>t.goalId===g.id).map(t=><T key={t.id} p={p} v="bodyMd">{t.done?'✓ ':'○ '}{t.title} · {t.date||'Someday'}</T>)}{!habit&&!tasks.some(t=>t.goalId===g.id)&&<Label p={p}>Link a habit or task to take the next step.</Label>}</Card>
 <T p={p} v="headlineMd">Why this matters</T><T p={p} v="bodyMd">{g.why||'Add your personal reason in Edit goal.'}</T>
 </ScrollView><Btn p={p} label="Edit goal" onPress={onEdit}/></Sheet>
}
