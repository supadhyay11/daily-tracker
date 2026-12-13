import React, { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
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
  DAY_LETTERS,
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
  onPaywall,
}: {
  p: Palette;
  onPaywall: () => void;
}) {
  const { habits, plus } = useStore();
  const [limit, setLimit] = useState(false);
  const [tab, setTab] = useState<Tab>("tasks");
  const [sheet, setSheet] = useState<null | "habit" | "goal">(null);
  const [editing, setEditing] = useState<Habit | null>(null);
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
        <T p={p} v="headlineLg">
          Your plan
        </T>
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
          onEdit={(h) => {
            setEditing(h);
            setSheet("habit");
          }}
        />
      )}
      {tab === "tasks" && <TasksTab p={p} focusSignal={taskFocus} />}
      {tab === "goals" && <GoalsTab p={p} />}
      {tab === "calendar" && <CalendarTab p={p} />}
      <HabitSheet
        p={p}
        visible={sheet === "habit"}
        habit={editing}
        onClose={() => setSheet(null)}
      />
      <GoalSheet
        p={p}
        visible={sheet === "goal"}
        onClose={() => setSheet(null)}
      />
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
      <Card p={p} style={{ gap: 8, padding: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View style={{ flex: 2.5 }} />
          {dates.map((d) => (
            <View key={dayKey(d)} style={{ flex: 1, alignItems: "center" }}>
              <T p={p} v="labelSm">
                {DAY_LETTERS[d.getDay()]}
              </T>
              <T p={p} v="labelSm" color={p.onSurfaceVariant}>
                {d.getDate()}
              </T>
            </View>
          ))}
        </View>
        {habits.map((h) => (
          <View
            key={h.id}
            style={{
              flexDirection: "row",
              alignItems: "center",
              borderTopWidth: 1,
              borderColor: p.outlineVariant,
              minHeight: 52,
            }}
          >
            <Pressable
              onPress={() => onEdit(h)}
              accessibilityLabel={"Edit " + h.name}
              style={{ flex: 2.5, minHeight: 44, justifyContent: "center" }}
            >
              <T p={p} v="labelMd" numberOfLines={2}>
                {h.name}
              </T>
            </Pressable>
            {dates.map((d) => {
              const key = dayKey(d),
                done = !!days[key]?.done.includes(h.id),
                planned = h.days.includes(d.getDay()),
                future = key > dayKey();
              return (
                <Pressable
                  key={key}
                  disabled={future || (!planned && !done)}
                  accessibilityRole="checkbox"
                  accessibilityLabel={h.name + " " + key}
                  accessibilityState={{
                    checked: done,
                    disabled: future || (!planned && !done),
                  }}
                  onPress={() =>
                    setDays((ds) => {
                      const old = ds[key] ?? {
                        done: [],
                        gratitude: "",
                        water: 0,
                        bigThing: "",
                        bigDone: false,
                      };
                      return {
                        ...ds,
                        [key]: {
                          ...old,
                          done: done
                            ? old.done.filter((x) => x !== h.id)
                            : [...old.done, h.id],
                        },
                      };
                    })
                  }
                  style={{
                    flex: 1,
                    minHeight: 44,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon
                    name={
                      done
                        ? "check-circle"
                        : planned
                          ? "radio-button-unchecked"
                          : "remove"
                    }
                    size={20}
                    color={
                      done
                        ? p.primary
                        : planned
                          ? p.outline
                          : p.onSurfaceVariant
                    }
                  />
                </Pressable>
              );
            })}
          </View>
        ))}
      </Card>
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
  const { settings, tasks, habits } = useStore();
  const { meetings, demo } = useTodayMeetings(settings.calendar, date);
  const key = dayKey(date);
  const shift = (n: number) =>
    setDate((d) => {
      const x = new Date(d);
      x.setDate(x.getDate() + n);
      return x;
    });
  return (
    <>
      <T p={p} v="headlineMd">
        Make room for life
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
      <Card p={p} style={{ gap: 12 }}>
        <T p={p} v="titleLg">
          Calendar {demo ? "· Preview" : ""}
        </T>
        {meetings.length ? (
          meetings.map((m) => (
            <View
              key={m.id}
              style={{ flexDirection: "row", alignItems: "center", gap: 12 }}
            >
              <T p={p} v="labelMd" color={p.primary}>
                {fmtTime(m.start)}
              </T>
              <View
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: p.primaryContainer,
                }}
              >
                <T p={p} v="bodyMd">
                  {m.title}
                </T>
              </View>
            </View>
          ))
        ) : (
          <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
            {settings.calendar
              ? "No calendar events available."
              : "Calendar is disabled in settings."}
          </T>
        )}
      </Card>
      <Card p={p} style={{ gap: 10 }}>
        <T p={p} v="titleLg">
          Your essentials
        </T>
        {habits
          .filter((h) => h.days.includes(date.getDay()))
          .map((h) => (
            <T key={h.id} p={p} v="bodyMd">
              {h.name}
              {h.time ? " · " + h.time : ""}
            </T>
          ))}
        {tasks
          .filter((t) => t.date === key)
          .map((t) => (
            <T key={t.id} p={p} v="bodyMd">
              {t.done ? "✓ " : ""}
              {t.title}
            </T>
          ))}
        {!habits.some((h) => h.days.includes(date.getDay())) &&
          !tasks.some((t) => t.date === key) && (
            <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
              Nothing scheduled.
            </T>
          )}
      </Card>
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
  const { setHabits } = useStore();
  const [name, setName] = useState("");
  const [days, setDays] = useState<number[]>(ALL_DAYS);
  const [time, setTime] = useState("");
  const [key, setKey] = useState("");
  const sig = visible ? (habit?.id ?? "new") : "";
  if (sig !== key) {
    setKey(sig);
    if (visible) {
      setName(habit?.name ?? "");
      setDays(habit?.days ?? ALL_DAYS);
      setTime(habit?.time ?? "");
    }
  }
  const save = () => {
    const n = name.trim();
    if (!n || !days.length) return;
    const next: Habit = {
      id: habit?.id ?? uid(),
      name: n,
      days,
      time: time || undefined,
      minutes: habit?.minutes,
    };
    setHabits((hs) =>
      habit ? hs.map((x) => (x.id === habit.id ? next : x)) : [...hs, next],
    );
    onClose();
  };
  return (
    <Sheet
      p={p}
      visible={visible}
      onClose={onClose}
      title={habit ? "Edit habit" : "New habit"}
    >
      <View style={{ gap: space.xs }}>
        <Label p={p}>Habit name</Label>
        <Field
          p={p}
          value={name}
          onChangeText={setName}
          placeholder="Evening journal"
        />
      </View>
      <View style={{ gap: space.xs }}>
        <Label p={p}>Weekdays</Label>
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
        <Label p={p}>Reminder (optional)</Label>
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
      <Btn
        p={p}
        label="Save habit"
        onPress={save}
        disabled={!name.trim() || !days.length}
      />
      {habit ? (
        <Btn
          p={p}
          kind="quiet"
          label="Delete habit"
          onPress={() => {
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

function TasksTab({ p, focusSignal }: { p: Palette; focusSignal: number }) {
  const { tasks, setTasks, goals } = useStore();
  const [goalId, setGoalId] = useState<string | undefined>();
  const [text, setText] = useState("");
  const [scheduled, setScheduled] = useState(dayKey());
  const add = () => {
    const t = text.trim();
    if (!t) return;
    setTasks((ts) => [
      ...ts,
      {
        id: uid(),
        title: t,
        date: scheduled,
        done: false,
        ...(goalId ? { goalId } : {}),
      },
    ]);
    setText("");
    setGoalId(undefined);
  };
  const keys = [
    ...new Set([
      ...weekKeys(),
      ...tasks.filter((t) => t.date >= dayKey()).map((t) => t.date),
    ]),
  ].sort();
  const overdue = tasks.filter((t) => t.date < keys[0] && !t.done);
  return (
    <>
      <View
        style={{ flexDirection: "row", gap: space.sm, alignItems: "center" }}
      >
        <View style={{ flex: 1 }}>
          <Field
            key={focusSignal}
            autoFocus={focusSignal > 0}
            p={p}
            value={text}
            onChangeText={setText}
            placeholder="Add a task…"
          />
        </View>
        <RoundButton p={p} icon="add" label="Add task" onPress={add} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <T p={p} v="labelMd" color={p.onSurfaceVariant}>
          Schedule
        </T>
        <RoundButton
          p={p}
          icon="chevron-left"
          label="Earlier date"
          onPress={() => {
            const d = keyToDate(scheduled);
            d.setDate(d.getDate() - 1);
            setScheduled(dayKey(d));
          }}
        />
        <T p={p} v="labelMd">
          {scheduled === dayKey()
            ? "Today"
            : keyToDate(scheduled).toLocaleDateString([], {
                month: "short",
                day: "numeric",
              })}
        </T>
        <RoundButton
          p={p}
          icon="chevron-right"
          label="Later date"
          onPress={() => {
            const d = keyToDate(scheduled);
            d.setDate(d.getDate() + 1);
            setScheduled(dayKey(d));
          }}
        />
      </View>
      {goals.length > 0 && (
        <View style={{ gap: 6 }}>
          <T p={p} v="labelMd" color={p.onSurfaceVariant}>
            Connect to a goal (optional)
          </T>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
            {goals.map((g) => (
              <Chip
                key={g.id}
                p={p}
                label={g.title}
                on={goalId === g.id}
                onPress={() => setGoalId(goalId === g.id ? undefined : g.id)}
              />
            ))}
          </View>
        </View>
      )}
      {overdue.length > 0 && (
        <TaskGroup p={p} heading="Ready to revisit" items={overdue} />
      )}
      {keys.map((k, i) => {
        const items = tasks.filter((t) => t.date === k);
        if (!items.length && i > 1) return null;
        return (
          <TaskGroup
            key={k}
            p={p}
            heading={dayHeading(k, i)}
            items={items}
            empty={i < 2}
          />
        );
      })}
    </>
  );
}

function TaskGroup({
  p,
  heading,
  items,
  empty,
}: {
  p: Palette;
  heading: string;
  items: Task[];
  empty?: boolean;
}) {
  const { setTasks } = useStore();
  return (
    <Card p={p} style={{ gap: space.xs }}>
      <T p={p} v="labelMd" color={p.primary}>
        {heading}
      </T>
      {items.length === 0 && empty ? (
        <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
          Nothing planned.
        </T>
      ) : null}
      {items.map((t, i) => (
        <View
          key={t.id}
          style={[
            {
              flexDirection: "row",
              alignItems: "center",
              minHeight: 44,
              gap: space.sm,
            },
            i > 0 && { borderTopWidth: 1, borderColor: p.outlineVariant },
          ]}
        >
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel={t.title}
            accessibilityState={{ checked: t.done }}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              gap: space.sm,
              minHeight: 44,
            }}
            onPress={() =>
              setTasks((ts) =>
                ts.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)),
              )
            }
          >
            <Icon
              name={t.done ? "check-circle" : "radio-button-unchecked"}
              size={22}
              color={t.done ? p.primary : p.outline}
            />
            <T
              p={p}
              v="bodyLg"
              color={t.done ? p.onSurfaceVariant : p.onSurface}
              style={{
                flexShrink: 1,
                textDecorationLine: t.done ? "line-through" : "none",
              }}
            >
              {t.title}
            </T>
          </Pressable>
          {t.done ? (
            <T p={p} v="labelSm" color={p.onSurfaceVariant}>
              Done
            </T>
          ) : (
            <Pressable
              accessibilityLabel={`Delete ${t.title}`}
              onPress={() => setTasks((ts) => ts.filter((x) => x.id !== t.id))}
              style={{ padding: space.sm }}
            >
              <Icon name="delete-outline" size={20} color="#DC2626" />
            </Pressable>
          )}
        </View>
      ))}
    </Card>
  );
}

function GoalsTab({ p }: { p: Palette }) {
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
      {goals.map((g) => {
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
              <Icon name="flag" color={p.primary} size={20} />
            </View>
            <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
              {`${g.due ? `Target: ${new Date(g.due).toLocaleDateString([], { month: "short", day: "numeric" })} · ` : ""}${g.current} of ${g.target}`}
            </T>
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
                      ts.map((x) => (x.id === t.id ? { ...x, done: true } : x)),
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
                  label="Log +1"
                  on
                  onPress={() =>
                    setGoals((gs) =>
                      gs.map((x) =>
                        x.id === g.id ? { ...x, current: x.current + 1 } : x,
                      ),
                    )
                  }
                />
                <Chip
                  p={p}
                  small
                  label="Delete"
                  onPress={() =>
                    setGoals((gs) => gs.filter((x) => x.id !== g.id))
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

function GoalSheet({
  p,
  visible,
  onClose,
}: {
  p: Palette;
  visible: boolean;
  onClose: () => void;
}) {
  const { setGoals, habits } = useStore();
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("10");
  const [due, setDue] = useState<"none" | "month" | "year">("none");
  const [habitId, setHabitId] = useState<string | undefined>();
  const save = () => {
    const t = title.trim();
    const n = parseInt(target, 10);
    if (!t || !n || n < 1) return;
    const now = new Date();
    const dueDate =
      due === "month"
        ? new Date(now.getFullYear(), now.getMonth() + 1, 0)
        : due === "year"
          ? new Date(now.getFullYear(), 11, 31)
          : undefined;
    const g: Goal = {
      id: uid(),
      title: t,
      target: n,
      current: 0,
      due: dueDate?.toISOString(),
      habitId,
    };
    setGoals((gs) => [...gs, g]);
    setTitle("");
    setTarget("10");
    setDue("none");
    setHabitId(undefined);
    onClose();
  };
  return (
    <Sheet p={p} visible={visible} onClose={onClose} title="New goal">
      <View style={{ gap: space.xs }}>
        <Label p={p}>Goal</Label>
        <Field
          p={p}
          value={title}
          onChangeText={setTitle}
          placeholder="Read 12 books this year"
        />
      </View>
      <View style={{ gap: space.xs }}>
        <Label p={p}>Target number</Label>
        <Field
          p={p}
          value={target}
          onChangeText={(t) => setTarget(t.replace(/[^0-9]/g, ""))}
          placeholder="12"
        />
      </View>
      <View style={{ gap: space.xs }}>
        <Label p={p}>Target date (optional)</Label>
        <View style={{ flexDirection: "row", gap: space.xs }}>
          <Chip
            p={p}
            label="None"
            on={due === "none"}
            onPress={() => setDue("none")}
          />
          <Chip
            p={p}
            label="End of month"
            on={due === "month"}
            onPress={() => setDue("month")}
          />
          <Chip
            p={p}
            label="End of year"
            on={due === "year"}
            onPress={() => setDue("year")}
          />
        </View>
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
      <Btn
        p={p}
        label="Save goal"
        onPress={save}
        disabled={!title.trim() || !parseInt(target, 10)}
      />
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
