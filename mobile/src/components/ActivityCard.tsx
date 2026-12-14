import React, { useState, useRef, useEffect } from 'react';
import { AppState, Platform, View } from 'react-native';
import { readActivity, manageAccess } from '../activity';
import { useStored } from '../storage';
import { useStore } from '../store';
import { Card, Chip, T, Label } from './ui';
import { Palette } from '../theme';

export function ActivityCard({ p }: { p: Palette }) {
  const { todayKey } = useStore();
  const [enabled, setEnabled, ready] = useStored('activityEnabled', false);
  const [data, setData] = useState<{ steps?: number; meters?: number }>();
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const version = useRef(0);
  const busy = useRef(false);
  const ios = Platform.OS === 'ios';
  const source = ios ? 'Apple Health' : 'Health Connect';
  async function load(ask = false) {
    if (busy.current) return;
    const request = ++version.current;
    busy.current = true;
    setLoading(true);
    setError(false);
    setData(undefined);
    try {
      const now = new Date(),
        start = new Date(now);
      start.setHours(0, 0, 0, 0);
      const result = await readActivity(ask, start, now);
      if (version.current !== request) return;
      if (ask) setEnabled(true);
      setData(result);
    } catch {
      if (version.current === request) setError(true);
    } finally {
      if (version.current === request) {
        busy.current = false;
        setLoading(false);
      }
    }
  }
  useEffect(() => {
    if (!ready || !enabled || Platform.OS === 'web') return;
    void load();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load();
      else if (state === 'background') setData(undefined);
    });
    return () => {
      sub.remove();
      version.current++;
      busy.current = false;
    };
  }, [ready, enabled, todayKey]);
  if (Platform.OS === 'web' || !ready) return null;
  return (
    <Card p={p} style={{ gap: 12 }}>
      <T p={p} v="headlineMd">
        Movement today
      </T>
      <Label p={p}>{source} · Read only</Label>
      {!enabled && (
        <T p={p} v="bodyMd">
          See today’s steps and {ios ? 'walking and running ' : ''}distance here. Readings stay on this device
          and are never saved to your account.
        </T>
      )}
      {loading && <Label p={p}>Checking for activity…</Label>}
      {error && (
        <Label p={p}>
          {ios
            ? 'Apple Health is unavailable. Check Health access and try again.'
            : 'Check that Health Connect is installed, up to date and accessible.'}
        </Label>
      )}
      {enabled && data && (
        <>
          <View style={{ flexDirection: 'row', gap: 30 }}>
            <View>
              <T p={p} v="headlineLg" color={p.primary}>
                {data.steps?.toLocaleString() ?? '—'}
              </T>
              <Label p={p}>Steps</Label>
            </View>
            <View>
              <T p={p} v="headlineLg" color={p.primary}>
                {data.meters == null ? '—' : (data.meters / 1609.344).toFixed(2)}
              </T>
              <Label p={p}>Miles</Label>
            </View>
          </View>
          {(data.steps == null || data.meters == null) && (
            <Label p={p}>A dash means no readings are available or access is off.</Label>
          )}
        </>
      )}
      {enabled && (
        <Label p={p}>
          {ios
            ? 'Change access in Health → your profile → Apps → Antwise.'
            : 'Manage permissions in Health Connect.'}{' '}
          Disconnect stops reads in Antwise.
        </Label>
      )}
      {!loading && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip p={p} on label={enabled ? 'Refresh' : 'Connect ' + source} onPress={() => load(!enabled)} />
          {enabled && !ios && (
            <Chip
              p={p}
              label="Permissions"
              onPress={() => {
                try {
                  manageAccess();
                } catch {
                  setError(true);
                }
              }}
            />
          )}
          {enabled && (
            <Chip
              p={p}
              label="Disconnect"
              onPress={() => {
                version.current++;
                setEnabled(false);
                setData(undefined);
                setError(false);
              }}
            />
          )}
        </View>
      )}
    </Card>
  );
}
