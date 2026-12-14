import { byGoal, dueLabel, dueKey } from "../goals";
import { Avatar, promptFor } from '../components/Profile';
import React, { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  TextInput,
  View,
  StyleSheet,
  AppState,
} from "react-native";
import { Card, Icon, RoundButton, T, Btn, Field } from "../components/ui";
import { fmtTime, useTodayMeetings } from "../calendar";
import { DayState, Habit } from "../data";
import { Palette, ThemePref, mood, radius, space, type } from "../theme";
import { useStore } from "../store";
type Props = {
  p: Palette;
  habits: Habit[];
  day: DayState;
  setDay: (f: (d: DayState) => DayState) => void;
  theme: ThemePref;
  onTheme: () => void;
  onHistory: () => void;
  onReminders: () => void;
  onSettings: () => void;
  onPlan: () => void;
  onWrapUp: () => void;
  showCalendar?: boolean;
  name?: string;
};
export function TodayScreen({
  p,
  habits,
  day,
  setDay,
  onHistory,
  onReminders,
  onSettings,
  onPlan,
  onWrapUp,
  showCalendar = true,
  name,
}: Props) {
  const { settings, tasks, goals, setGoals, setTasks, todayKey } = useStore();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") setNow(new Date());
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, []);
  const hour = now.getHours(),
    evening = hour >= 18;
  const greeting =
    hour < 12 ? "Good morning" : evening ? "Good evening" : "Good afternoon";
  const todays = habits.filter((h) => h.days.includes(now.getDay()));
  const focus = goals.filter(g => g.current < g.target).sort(byGoal)[0];
  const todayTasks = tasks.filter((t) => t.date === todayKey);
  const done =
    todays.filter((h) => day.done.includes(h.id)).length +
    todayTasks.filter((t) => t.done).length;
  const total = todays.length + todayTasks.length;
  const { meetings, demo, notice } = useTodayMeetings(showCalendar);
  const upcoming = meetings.filter((m) => !m.allDay && m.start >= now).slice(0, 3);
  const row = {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    gap: space.sm,
  };
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 16, paddingBottom: 28, gap: 18 }}
    >
      <View style={row}>
        <T p={p} v="headlineMd" color={p.primary}>
          antwise
        </T>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <RoundButton
            p={p}
            icon="calendar-today"
            label="History"
            onPress={onHistory}
          />
          <RoundButton p={p} icon="notifications-none" label="Reminders" onPress={onReminders}/>
          <Avatar p={p} onPress={onSettings}/>
        </View>
      </View>
      <View style={{ gap: 4 }}>
        <T p={p} v="labelMd" color={p.onSurfaceVariant}>
          {now
            .toLocaleDateString([], {
              weekday: "long",
              month: "long",
              day: "numeric",
            })
            .toUpperCase()}
        </T>
        <T p={p} v="headlineLg">
          {greeting}
          {name ? ", " + name : ""}.
        </T>
        <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
          {evening
            ? "A moment to appreciate your day."
            : promptFor(settings.priorities) ?? "Small steps. Better days."}
        </T>
      </View>
      <Card
        p={p}
        tone="primary"
        style={{ gap: 10, padding: 16, borderWidth: 0 }}
      >
        <View style={row}>
          <T p={p} v="labelMd" color={p.primary}>
            {evening
              ? "YOUR EVENING RESET"
              : hour < 12
                ? "TODAY’S INTENTION"
                : "YOUR DAILY FOCUS"}
          </T>
          <Icon name="auto-awesome" color={p.primary} size={20} />
        </View>
        <T p={p} v="headlineMd" color={p.onPrimaryContainer}>
          {evening ? "Close the day kindly." : "Make today count."}
        </T>
        <View style={row}>
          <TextInput
            accessibilityLabel="Daily intention"
            value={day.bigThing}
            onChangeText={(bigThing) =>
              setDay((d) => ({ ...d, bigThing, bigDone: false }))
            }
            placeholder="What matters most today?"
            placeholderTextColor={p.onSurfaceVariant}
            style={[
              type.bodyLg,
              {
                color: p.onPrimaryContainer,
                flex: 1,
                minHeight: 44,
                textDecorationLine: day.bigDone ? "line-through" : "none",
              },
            ]}
          />
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel="Complete intention"
            accessibilityState={{ checked: day.bigDone }}
            disabled={!day.bigThing.trim()}
            onPress={() => setDay((d) => ({ ...d, bigDone: !d.bigDone }))}
            style={{
              width: 44,
              height: 44,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon
              name={day.bigDone ? "check-circle" : "radio-button-unchecked"}
              color={p.primary}
              size={26}
            />
          </Pressable>
        </View>
        {evening && <Btn p={p} label="Reflect on my day" onPress={onWrapUp} />}
      </Card>
      {focus && <Card p={p} style={{gap:6}}>
        <T p={p} v="labelMd" color={p.primary}>
          {focus.priority ?? "Medium"} priority goal{dueKey(focus) ? " · " + dueLabel(focus,todayKey) : ""}
        </T>
        <T p={p} v="titleLg">{focus.title}</T>
        <View style={row}>
          <T p={p} v="bodyMd" style={{flex:1}}>{focus.current} of {focus.target}</T>
          <Pressable accessibilityRole="button" accessibilityLabel={"Record progress for " + focus.title}
            style={{minHeight:44,justifyContent:"center",paddingHorizontal:10}}
            onPress={() => setGoals(gs => gs.map(g => g.id === focus.id && g.current < g.target
              ? {...g,current:g.current+1} : g))}>
            <T p={p} v="labelMd" color={p.primary}>{focus.target===1 ? "Complete" : "Log +1"}</T>
          </Pressable>
        </View>
      </Card>}
      <View style={row}>
        <T p={p} v="titleLg">
          Today's essentials
        </T>
        <Pressable
          onPress={onPlan}
          style={{ minHeight: 44, justifyContent: "center" }}
        >
          <T p={p} v="labelMd" color={p.primary}>
            {total ? done + " of " + total : "Plan my day"}
          </T>
        </Pressable>
      </View>
      {!!total && (
        <View
          style={{
            height: 5,
            backgroundColor: p.outlineVariant,
            borderRadius: 4,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              height: 5,
              width: (done / total) * 100 + "%",
              backgroundColor: p.primary,
              borderRadius: 4,
            }}
          />
        </View>
      )}
      <Card p={p} style={{ paddingVertical: 4, gap: 0 }}>
        {!total && (
          <View style={{ paddingVertical: 12, gap: 8 }}>
            <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
              Nothing planned yet. Make room for one small thing.
            </T>
            <Btn p={p} label="Add an essential" onPress={onPlan} />
          </View>
        )}
        {todays.map((h) => (
          <Pressable
            key={h.id}
            accessibilityRole="checkbox"
            accessibilityLabel={h.name}
            accessibilityState={{ checked: day.done.includes(h.id) }}
            onPress={() =>
              setDay((d) => ({
                ...d,
                done: d.done.includes(h.id)
                  ? d.done.filter((x) => x !== h.id)
                  : [...d.done, h.id],
              }))
            }
            style={[
              row,
              {
                minHeight: 58,
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderColor: p.outlineVariant,
              },
            ]}
          >
            <View
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
              }}
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  backgroundColor: p.primaryContainer,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name="repeat" color={p.primary} size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <T
                  p={p}
                  v="bodyLg"
                  style={{
                    textDecorationLine: day.done.includes(h.id)
                      ? "line-through"
                      : "none",
                  }}
                >
                  {h.name}
                </T>
                <T p={p} v="labelSm" color={p.onSurfaceVariant}>
                  {h.minutes
                    ? h.minutes + " min · Habit"
                    : h.time || "Daily ritual"}
                </T>
              </View>
            </View>
            <Icon
              name={
                day.done.includes(h.id)
                  ? "check-circle"
                  : "radio-button-unchecked"
              }
              color={day.done.includes(h.id) ? p.primary : p.outline}
              size={24}
            />
          </Pressable>
        ))}
        {todayTasks.map((t) => (
          <Pressable
            key={t.id}
            accessibilityRole="checkbox"
            accessibilityLabel={t.title}
            accessibilityState={{ checked: t.done }}
            onPress={() =>
              setTasks((ts) =>
                ts.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)),
              )
            }
            style={[
              row,
              {
                minHeight: 58,
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderColor: p.outlineVariant,
              },
            ]}
          >
            <View
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
              }}
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  backgroundColor: p.surfaceContainer,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name="checklist" color={p.primary} size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <T
                  p={p}
                  v="bodyLg"
                  style={{
                    textDecorationLine: t.done ? "line-through" : "none",
                  }}
                >
                  {t.title}
                </T>
                <T p={p} v="labelSm" color={p.onSurfaceVariant}>
                  {goals.find(g => g.id === t.goalId)?.title ?? "Task"}
                </T>
              </View>
            </View>
            <Icon
              name={t.done ? "check-circle" : "radio-button-unchecked"}
              color={t.done ? p.primary : p.outline}
              size={24}
            />
          </Pressable>
        ))}
      </Card>
      {showCalendar && (
        <>
          <View style={row}>
            <T p={p} v="titleLg">
              Coming up
            </T>
            {demo && (
              <T p={p} v="labelSm" color={p.onSurfaceVariant}>
                Preview events
              </T>
            )}
          </View>
          <Card p={p} tone="low" style={{ gap: 10 }}>
            {upcoming.length ? (
              upcoming.map((m) => (
                <View key={m.id} style={row}>
                  <Icon name="event" color={p.primary} />
                  <View style={{ flex: 1 }}>
                    <T p={p} v="titleMd">
                      {m.title}
                    </T>
                    <T p={p} v="labelMd" color={p.onSurfaceVariant}>
                      {fmtTime(m.start)}
                    </T>
                  </View>
                </View>
              ))
            ) : (
              <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
                {notice || "No upcoming timed events."}
              </T>
            )}
          </Card>
        </>
      )}
      <Card p={p} tone="low" style={{ gap: 10, borderWidth: 0 }}>
        <T p={p} v="titleLg">
          How are you feeling?
        </T>
        <View style={{ flexDirection: "row", gap: 4 }}>
          {mood.icons.map((ic, i) => (
            <Pressable
              key={ic}
              accessibilityRole="button"
              accessibilityLabel={mood.labels[i]}
              accessibilityState={{ selected: day.mood === i }}
              onPress={() =>
                setDay((d) => ({ ...d, mood: d.mood === i ? undefined : i }))
              }
              style={{
                flex: 1,
                minHeight: 64,
                borderRadius: 12,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: p.moodBg[i],
                borderWidth: day.mood === i ? 2 : 0,
                borderColor: mood.colors[i],
              }}
            >
              <Icon name={ic} color={mood.colors[i]} size={26} />
              <T p={p} v="labelSm">
                {mood.labels[i]}
              </T>
            </Pressable>
          ))}
        </View>
        <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
          {day.mood == null
            ? "Whatever you’re feeling is welcome here."
            : "Thanks for taking a moment for yourself."}
        </T>
      </Card>
      <Card p={p} style={{ gap: 8 }}>
        <T p={p} v="titleMd">
          One good thing today
        </T>
        <Field
          p={p}
          value={day.gratitude}
          onChangeText={(gratitude) => setDay((d) => ({ ...d, gratitude }))}
          placeholder="Something I’m grateful for…"
        />
      </Card>
      <Card p={p} style={row}>
        <View style={{ flex: 1 }}>
          <T p={p} v="titleMd">
            Water
          </T>
          <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
            {day.water.toLocaleString()} ml logged
          </T>
        </View>
        <Btn
          p={p}
          kind="secondary"
          label="+250 ml"
          onPress={() => setDay((d) => ({ ...d, water: d.water + 250 }))}
        />
      </Card>
      {!evening && (
        <Btn p={p} kind="quiet" label="Reflect on my day" onPress={onWrapUp} />
      )}
    </ScrollView>
  );
}
