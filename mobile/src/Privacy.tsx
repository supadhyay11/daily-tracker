import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Platform, Switch, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Auth from 'expo-local-authentication';
import * as Capture from 'expo-screen-capture';
import { Btn, Icon, T } from './components/ui';
import { usePalette } from './theme';
import { useStore } from './store';

const key = 'antly:deviceLock';
const DeviceLock = createContext({ enabled: false, busy: false, change: async (_v: boolean) => {} });
export function LockSwitch() {
  const lock = useContext(DeviceLock);
  return (
    <Switch
      accessibilityLabel="App lock"
      disabled={lock.busy}
      value={lock.enabled}
      onValueChange={lock.change}
    />
  );
}
export async function clearLock() {
  await AsyncStorage.removeItem(key);
}

export function Privacy({ children }: { children: React.ReactNode }) {
  const s = useStore();
  const p = usePalette(s.theme);
  const [enabled, setEnabled] = useState(false);
  const [locked, setLocked] = useState(true);
  const [ready, setReady] = useState(Platform.OS === 'web');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const working = useRef(false);
  async function load() {
    try {
      const on = (await AsyncStorage.getItem(key)) !== null;
      setEnabled(on);
      setLocked(on);
      setReady(true);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  useEffect(() => {
    if (Platform.OS !== 'web') void load();
  }, []);
  useEffect(() => {
    if (!enabled) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') setLocked(true);
    });
    const ios = Platform.OS === 'ios';
    void (ios ? Capture.enableAppSwitcherProtectionAsync() : Capture.preventScreenCaptureAsync()).catch(
      () => {},
    );
    return () => {
      sub.remove();
      void (ios ? Capture.disableAppSwitcherProtectionAsync() : Capture.allowScreenCaptureAsync()).catch(
        () => {},
      );
    };
  }, [enabled]);
  useEffect(() => {
    if (s.ready && !s.settings.onboarded && enabled && !locked) setEnabled(false);
  }, [s.ready, s.settings.onboarded, enabled, locked]);
  async function authenticate(next?: boolean) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    try {
      if (next && !(await Auth.isEnrolledAsync())) {
        Alert.alert(
          'Set up biometrics first',
          'Enable Face ID or fingerprint recognition in device settings.',
        );
        return;
      }
      const result = await Auth.authenticateAsync({
        promptMessage: next === undefined ? 'Unlock Antwise' : 'Confirm app lock change',
        fallbackLabel: 'Use device passcode',
      });
      if (!result.success || AppState.currentState === 'background') return;
      if (next !== undefined) {
        if (next) await AsyncStorage.setItem(key, 'on');
        else await clearLock();
        setEnabled(next);
      }
      setLocked(false);
    } catch {
      Alert.alert('Could not verify', 'Check your device settings and try again.');
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  if (!ready || (enabled && locked))
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: p.background,
          justifyContent: 'center',
          alignItems: 'center',
          gap: 18,
          padding: 24,
        }}
      >
        <Icon name="lock" color={p.primary} size={38} />
        <T p={p} v="headlineMd">
          {failed ? 'Could not read lock settings' : 'Antwise'}
        </T>
        {failed ? (
          <Btn p={p} label="Retry" onPress={load} />
        ) : ready ? (
          <Btn p={p} label="Unlock" disabled={busy} onPress={() => authenticate()} />
        ) : null}
      </View>
    );
  return (
    <DeviceLock.Provider value={{ enabled, busy, change: authenticate }}>{children}</DeviceLock.Provider>
  );
}
