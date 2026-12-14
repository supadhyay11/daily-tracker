import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { DAY_LETTERS, keyToDate } from '../data';
import { dayKey } from '../storage';
import type { Palette } from '../theme';
import { Chip, RoundButton, T } from './ui';

export function DatePicker({ p, value, change, optional = false }: {
  p: Palette; value: string; change: (date: string) => void; optional?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(new Date());
  const year = month.getFullYear(), index = month.getMonth();
  const first = new Date(year, index, 1).getDay();
  const count = new Date(year, index + 1, 0).getDate();
  const now = new Date();
  const pick = (date: string) => { change(date); setOpen(false); };
  const shift = (n: number) => setMonth(new Date(year,index+n,1));
  const format = (key: string) => keyToDate(key).toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric'
  });
  return <View>
    <View style={{flexDirection:'row',gap:6,flexWrap:'wrap'}}>
      <Chip p={p} label={value ? format(value) : 'Choose date'} on={!!value || open}
        onPress={() => { setMonth(value ? keyToDate(value) : now); setOpen(!open); }}/>
      {optional && value && <Chip p={p} label="Clear date" onPress={() => pick('')}/>}
    </View>
    {open && <>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
        <RoundButton p={p} icon="chevron-left" label="Previous month" onPress={() => shift(-1)}/>
        <T p={p} v="titleMd">{month.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</T>
        <RoundButton p={p} icon="chevron-right" label="Next month" onPress={() => shift(1)}/>
      </View>
      <View style={{flexDirection:'row'}}>
        {DAY_LETTERS.map((letter,i) => <T key={i} p={p} v="labelSm" style={{flex:1,textAlign:'center'}}>{letter}</T>)}
      </View>
      {Array.from({length:Math.ceil((count+first)/7)},(_,week) =>
        <View key={week} style={{flexDirection:'row'}}>
          {DAY_LETTERS.map((_,i) => {
            const day = week*7+i-first+1;
            if(day<1 || day>count) return <View key={i} style={{flex:1}}/>;
            const key = dayKey(new Date(year,index,day));
            return <Pressable key={i} accessibilityRole="button" accessibilityLabel={format(key)}
              accessibilityState={{selected:value===key}} onPress={() => pick(key)}
              style={{flex:1,minHeight:44,alignItems:'center',justifyContent:'center',borderRadius:16,
                backgroundColor:key===value?p.primary:'transparent'}}>
              <T p={p} v="labelMd" color={key===value?p.onPrimary:key===dayKey(now)?p.primary:p.onSurface}>{day}</T>
            </Pressable>;
          })}
        </View>)}
      <View style={{flexDirection:'row',gap:6,flexWrap:'wrap'}}>
        <Chip p={p} label="Today" onPress={() => pick(dayKey(now))}/>
        <Chip p={p} label="Month end" onPress={() => pick(dayKey(new Date(year,index+1,0)))}/>
        <Chip p={p} label="Year end" onPress={() => pick(dayKey(new Date(year,11,31)))}/>
      </View>
    </>}
  </View>;
}
