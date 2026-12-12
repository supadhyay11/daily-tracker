import React from 'react';
import { Pressable, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { MaterialIcons } from '@expo/vector-icons';
import { Palette, radius, space, type } from '../theme';

export type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color: string }) {
  return <MaterialIcons name={name} size={size} color={color} />;
}

export function Card({
  p,
  children,
  tone = 'surface',
  style,
}: {
  p: Palette;
  children: React.ReactNode;
  tone?: 'surface' | 'low' | 'primary';
  style?: ViewStyle;
}) {
  const bg = tone === 'surface' ? p.surface : tone === 'low' ? p.surfaceLow : p.primaryContainer;
  return (
    <View style={[styles.card, { backgroundColor: bg, borderColor: p.outlineVariant }, style]}>{children}</View>
  );
}

export function T({
  p,
  v,
  color,
  children,
  style,
  numberOfLines,
}: {
  p: Palette;
  v: keyof typeof type;
  color?: string;
  children: React.ReactNode;
  style?: TextStyle;
  numberOfLines?: number;
}) {
  return (
    <Text numberOfLines={numberOfLines} style={[type[v], { color: color ?? p.onSurface }, style]}>
      {children}
    </Text>
  );
}

export function ProgressRing({ p, value }: { p: Palette; value: number }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={44} height={44} viewBox="0 0 36 36" style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={18} cy={18} r={r} fill="none" stroke={p.outlineVariant} strokeWidth={3} />
        <Circle
          cx={18}
          cy={18}
          r={r}
          fill="none"
          stroke={p.primary}
          strokeWidth={3}
          strokeDasharray={`${c}`}
          strokeDashoffset={c * (1 - pct)}
          strokeLinecap="round"
        />
      </Svg>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <T p={p} v="labelMd">{`${Math.round(pct * 100)}%`}</T>
        </View>
      </View>
    </View>
  );
}

export function RoundButton({
  p,
  icon,
  label,
  onPress,
}: {
  p: Palette;
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.round,
        { backgroundColor: p.surface, borderColor: p.outlineVariant, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Icon name={icon} size={20} color={p.onSurface} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth * 2, borderRadius: radius.card, padding: space.md },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
