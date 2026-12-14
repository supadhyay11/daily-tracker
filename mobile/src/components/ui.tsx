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

// ---------- Shared building blocks for the other screens ----------
import { KeyboardAvoidingView, Modal, Platform, TextInput } from 'react-native';
import { font } from '../theme';

export function Btn({
  p, label, onPress, kind = 'primary', disabled, style,
}: {
  p: Palette; label: string; onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger' | 'quiet'; disabled?: boolean; style?: ViewStyle;
}) {
  const bg = kind === 'primary' ? p.primary : kind === 'danger' ? '#DC2626' : kind === 'quiet' ? p.surfaceContainer : p.surface;
  const fg = kind === 'primary' ? p.onPrimary : kind === 'danger' ? '#FFFFFF' : p.onSurface;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        { minHeight: 48, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg,
          backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
          borderWidth: kind === 'secondary' ? 1 : 0, borderColor: p.outlineVariant },
        style,
      ]}
    >
      <T p={p} v="labelLg" color={fg}>{label}</T>
    </Pressable>
  );
}

export function Pill({
  p, label, icon, onPress,
}: { p: Palette; label: string; icon?: IconName; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.full, backgroundColor: p.primary,
        flexDirection: 'row', alignItems: 'center', gap: space.xs, opacity: pressed ? 0.8 : 1,
      })}
    >
      {icon ? <Icon name={icon} size={18} color={p.onPrimary} /> : null}
      <T p={p} v="labelMd" color={p.onPrimary}>{label}</T>
    </Pressable>
  );
}

export function Chip({
  p, label, on, onPress, small,
}: { p: Palette; label: string; on?: boolean; onPress?: () => void; small?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.full,
        backgroundColor: on ? p.primaryContainer : p.surfaceContainer,
        borderWidth: on ? 1 : 0, borderColor: p.primary, alignItems: 'center', justifyContent: 'center',
      }}
    >
      <T p={p} v="labelMd" color={on ? p.onPrimaryContainer : p.onSurface}>{label}</T>
    </Pressable>
  );
}

export function DayDot({
  p, letter, on, onPress, label,
}: { p: Palette; letter: string; on: boolean; onPress?: () => void; label?: string }) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      disabled={!onPress}
      style={{
        width: 32, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
        backgroundColor: on ? p.primaryContainer : p.surfaceContainer,
        borderWidth: on ? 1 : 0, borderColor: p.primary,
      }}
    >
      <T p={p} v="labelMd" color={on ? p.onPrimaryContainer : p.onSurfaceVariant}>{letter}</T>
    </Pressable>
  );
}

export function Seg({
  p, options, value, onChange,
}: { p: Palette; options: { id: string; label: string }[]; value: string; onChange: (id: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', padding: space.xs, borderRadius: radius.full, backgroundColor: p.surfaceContainer, borderWidth: 1, borderColor: p.outlineVariant }}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.id)}
            style={{ flex: 1, minHeight: 44, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? p.surface : 'transparent' }}
          >
            <T p={p} v="labelMd" color={on ? p.onSurface : p.onSurfaceVariant}>{o.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({
  p, value, onChangeText, placeholder, multiline, style, autoFocus,
}: {
  p: Palette; value: string; onChangeText: (t: string) => void; placeholder?: string;
  multiline?: boolean; style?: object; autoFocus?: boolean;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={p.onSurfaceVariant}
      multiline={multiline}
      autoFocus={autoFocus}
      style={[
        type.bodyMd,
        { fontFamily: font.regular, color: p.onSurface, backgroundColor: p.surfaceLow, borderColor: p.outlineVariant,
          borderWidth: 1, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: multiline ? space.md : 0,
          minHeight: multiline ? 120 : 44, textAlignVertical: multiline ? 'top' : 'center', outlineStyle: 'none' } as object,
        style,
      ]}
    />
  );
}

export function Header({
  p, title, onBack, right, backIcon = 'arrow-back',
}: { p: Palette; title?: string; onBack?: () => void; right?: React.ReactNode; backIcon?: IconName }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.md, paddingTop: space.md, paddingBottom: space.sm, minHeight: 64 }}>
      <View style={{ width: 64, alignItems: 'flex-start' }}>
        {onBack ? <RoundButton p={p} icon={backIcon} label="Back" onPress={onBack} /> : null}
      </View>
      <T p={p} v="titleLg">{title ?? ''}</T>
      <View style={{ width: 64, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

export function Sheet({
  p, visible, onClose, children, title,
}: { p: Palette; visible: boolean; onClose: () => void; children: React.ReactNode; title?: string }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }]} />
        <KeyboardAvoidingView style={{maxHeight:'92%'}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={{ backgroundColor: p.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: space.md, paddingBottom: space.xl, gap: space.md, alignSelf: 'center', width: '100%', maxWidth: 480, flexShrink: 1 }}>
            <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: p.outlineVariant }} />
            {title ? <T p={p} v="headlineMd">{title}</T> : null}
            {children}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

export function Label({ p, children }: { p: Palette; children: React.ReactNode }) {
  return <T p={p} v="labelMd" color={p.onSurfaceVariant}>{children}</T>;
}
