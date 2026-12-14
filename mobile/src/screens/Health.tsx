import { ActivityCard } from "../components/ActivityCard";
import React,{useState,useEffect} from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Card, Icon, Label, Pill, T, Field, Btn, Sheet } from "../components/ui";
import { WATER_GOAL, keyToDate } from "../data";
import { useStore } from "../store";
import { Palette, mood, radius, space } from "../theme";
import { dayKey } from "../storage";

const fmtDay = (k: string, todayKey: string) =>
  k === todayKey
    ? "Today"
    : keyToDate(k).toLocaleDateString([], {
        weekday: "short",
        month: "short",
        day: "numeric",
      });

export function HealthScreen({
  p,
  onWrite,
  onOpenEntry,
  onInsights,
  onHistory,onWrapUp,
}: {
  p: Palette;
  onWrite: () => void;
  onOpenEntry: (id: string) => void;
  onInsights: () => void;
  onHistory: () => void; onWrapUp?:()=>void;
}) {
  const { today, setToday, days, journal, todayKey } = useStore();
  const [breathing,setBreathing]=useState(false),[elapsed,setElapsed]=useState(0);
  useEffect(()=>{if(!breathing)return;const start=Date.now();const timer=setInterval(()=>{const n=Math.floor((Date.now()-start)/1000);setElapsed(Math.min(n,180));if(n>=180)clearInterval(timer)},250);return()=>clearInterval(timer)},[breathing]);
  const pct = Math.min(1, today.water / WATER_GOAL);
  const keys = Object.keys(days).sort().reverse();
  const moods = keys.filter((k) => days[k].mood != null).slice(0, 4);
  const grat = keys.filter((k) => days[k].gratitude.trim()).slice(0, 4);
  const entries = [...journal]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 3);
  const add = (n: number) => setToday((d) => ({ ...d, water: d.water + n }));
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    return dayKey(d);
  });
  const wins = week.reduce((n, k) => n + (days[k]?.done.length ?? 0), 0);
  const grateful = week.filter((k) => days[k]?.gratitude.trim()).length;

  return (
    <ScrollView
      contentContainerStyle={{
        padding: space.md,
        paddingTop: space.lg,
        paddingBottom: 28,
        gap: space.md,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: space.sm,
        }}
      >
        <View style={{ flex: 1, gap: space.xs }}>
          <Label p={p}>MIND & BODY</Label><T p={p} v="headlineLg">
            Well-being
          </T>
          <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
            Make space for your mind and body.
          </T>
        </View>
        <Pill p={p} icon="insights" label="Insights" onPress={onInsights} />
      </View>

      <Card p={p} tone="primary" style={{ gap: 12, borderWidth: 0 }}>
        <T p={p} v="headlineMd">
          How do you feel today?
        </T>
        <View style={{ flexDirection: "row", gap: 4 }}>
          {mood.icons.map((ic, i) => (
            <Pressable
              key={ic}
              accessibilityRole="button"
              accessibilityLabel={mood.labels[i]}
              accessibilityState={{ selected: today.mood === i }}
              onPress={() =>
                setToday((d) => ({ ...d, mood: d.mood === i ? undefined : i }))
              }
              style={{
                flex: 1,
                minHeight: 66,
                borderRadius: 12,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: p.moodBg[i],
                borderColor: mood.colors[i],
                borderWidth: today.mood === i ? 2 : 0,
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
          All feelings are welcome here.
        </T>
      </Card>
      <Card p={p} tone="primary" style={{gap:10}}><Label p={p}>GUIDED RESET · 3 MIN</Label><T p={p} v="headlineMd">A quiet breathing break</T><T p={p} v="bodyMd">Follow a gentle four-count rhythm, only as comfortable.</T><Btn p={p} label="Start breathing" onPress={()=>{setElapsed(0);setBreathing(true)}}/></Card>
      <Sheet p={p} visible={breathing} onClose={()=>setBreathing(false)} title="Guided reset"><View style={{alignItems:'center',padding:24,gap:18}}><View style={{width:150,height:150,borderRadius:75,backgroundColor:p.primaryContainer,alignItems:'center',justifyContent:'center'}}><T p={p} v="headlineMd" color={p.primary}>{elapsed>=180?'Complete':['Breathe in','Pause','Breathe out','Pause'][Math.floor(elapsed%16/4)]}</T><T p={p} v="headlineLg">{elapsed>=180?'✓':4-elapsed%4}</T></View><Label p={p}>{Math.floor((180-elapsed)/60)}:{String((180-elapsed)%60).padStart(2,'0')} remaining</Label></View><Btn p={p} label={elapsed>=180?'Done':'End session'} onPress={()=>setBreathing(false)}/></Sheet>
      <ActivityCard p={p}/>
      <Card p={p} style={{gap:8}}><T p={p} v="titleLg">Journal & gratitude</T><Btn p={p} kind="secondary" label="Write a note" onPress={onWrite}/>{onWrapUp&&<Btn p={p} kind="secondary" label="Evening Reset" onPress={onWrapUp}/>}</Card>
      <Card p={p} style={{ gap: space.sm }}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.sm,
            }}
          >
            <Icon name="water-drop" size={20} color={p.primary} />
            <T p={p} v="titleMd">
              Water intake
            </T>
          </View>
          <T
            p={p}
            v="labelLg"
            color={p.primary}
          >{`${today.water.toLocaleString()} / ${WATER_GOAL.toLocaleString()} ml`}</T>
        </View>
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
            }}
          />
        </View>
        <View style={{ flexDirection: "row", gap: space.xs }}>
          {[250, 500, 150].map((n, i) => (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={`Add ${n} ml`}
              onPress={() => add(n)}
              style={{
                minHeight: 36,
                paddingHorizontal: space.md,
                borderRadius: radius.full,
                justifyContent: "center",
                backgroundColor:
                  i === 0 ? p.primaryContainer : p.surfaceContainer,
              }}
            >
              <T
                p={p}
                v="labelMd"
                color={i === 0 ? p.onPrimaryContainer : p.onSurface}
              >{`+${n} ml`}</T>
            </Pressable>
          ))}
          {today.water > 0 && (
            <Pressable
              accessibilityLabel="Undo water"
              onPress={() =>
                setToday((d) => ({ ...d, water: Math.max(0, d.water - 250) }))
              }
              style={{
                minHeight: 36,
                paddingHorizontal: space.md,
                borderRadius: radius.full,
                justifyContent: "center",
              }}
            >
              <T p={p} v="labelMd" color={p.onSurfaceVariant}>
                Undo
              </T>
            </Pressable>
          )}
        </View>
      </Card>

      <Card p={p} style={{ gap: space.sm }}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <T p={p} v="titleLg">
            Your week in moments
          </T>
          <Pressable onPress={onHistory}>
            <T p={p} v="labelMd" color={p.primary}>
              Calendar
            </T>
          </Pressable>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          {week.map((k) => {
            const m = days[k]?.mood;
            return (
              <View key={k} style={{ alignItems: "center", gap: 6 }}>
                <Icon
                  name={m == null ? "radio-button-unchecked" : mood.icons[m]}
                  color={m == null ? p.outline : mood.colors[m]}
                  size={25}
                />
                <T p={p} v="labelSm">
                  {keyToDate(k).toLocaleDateString([], { weekday: "short" })}
                </T>
              </View>
            );
          })}
        </View>
        <T p={p} v="titleMd">
          Small wins
        </T>
        <T p={p} v="bodyMd">
          {wins} habits completed · {grateful} moments of gratitude
        </T>
        <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
          What would you like more of next week?
        </T>
        <Btn
          p={p}
          kind="secondary"
          label="Reflect on my week"
          onPress={onWrite}
        />
        {moods.length === 0 && (
          <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
            Your check-ins will appear here.
          </T>
        )}
        {moods.map((k, i) => {
          const m = days[k].mood as number;
          return (
            <View
              key={k}
              style={[
                {
                  flexDirection: "row",
                  alignItems: "center",
                  gap: space.sm,
                  paddingVertical: space.xs,
                },
                i > 0 && { borderTopWidth: 1, borderColor: p.outlineVariant },
              ]}
            >
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: p.moodBg[m],
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name={mood.icons[m]} size={18} color={mood.colors[m]} />
              </View>
              <View>
                <T p={p} v="bodyLg">
                  {mood.labels[m]}
                </T>
                <T p={p} v="labelSm" color={p.onSurfaceVariant}>
                  {fmtDay(k, todayKey)}
                </T>
              </View>
            </View>
          );
        })}
      </Card>

      <Card p={p} style={{ gap: space.sm }}>
        <T p={p} v="titleLg">
          One good thing today
        </T>
        <Field
          p={p}
          value={today.gratitude}
          onChangeText={(gratitude) => setToday((d) => ({ ...d, gratitude }))}
          placeholder="Something I’m grateful for…"
        />
        {grat.length === 0 && (
          <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
            Add one line on Today or in the evening wrap-up.
          </T>
        )}
        {grat.map((k, i) => (
          <View
            key={k}
            style={[
              { gap: 2, paddingVertical: space.xs },
              i > 0 && { borderTopWidth: 1, borderColor: p.outlineVariant },
            ]}
          >
            <T p={p} v="labelSm" color={p.onSurfaceVariant}>
              {fmtDay(k, todayKey)}
            </T>
            <T p={p} v="bodyLg">
              {days[k].gratitude}
            </T>
          </View>
        ))}
      </Card>

      <Card p={p} style={{ gap: space.sm }}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <T p={p} v="titleLg">
            Journal
          </T>
          <Pill p={p} icon="edit" label="Write" onPress={onWrite} />
        </View>
        {entries.length === 0 && (
          <T p={p} v="bodyMd" color={p.onSurfaceVariant}>
            A quiet space for your thoughts. Entries sync when you are signed
            in.
          </T>
        )}
        {entries.map((e, i) => (
          <Pressable
            key={e.id}
            accessibilityRole="button"
            accessibilityLabel={`Open ${e.title || "entry"}`}
            onPress={() => onOpenEntry(e.id)}
            style={[
              { gap: 2, paddingVertical: space.sm },
              i > 0 && { borderTopWidth: 1, borderColor: p.outlineVariant },
            ]}
          >
            <View
              style={{ flexDirection: "row", justifyContent: "space-between" }}
            >
              <T p={p} v="titleMd" style={{ flex: 1 }}>
                {e.title || "Untitled"}
              </T>
              <T p={p} v="labelSm" color={p.onSurfaceVariant}>
                {keyToDate(e.date).toLocaleDateString([], {
                  month: "short",
                  day: "numeric",
                })}
              </T>
            </View>
            <T p={p} v="bodyMd" color={p.onSurfaceVariant} numberOfLines={2}>
              {e.body}
            </T>
          </Pressable>
        ))}
      </Card>
    </ScrollView>
  );
}
