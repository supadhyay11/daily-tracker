import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

// Local-first persistence. Sync with Firebase comes later.
export function useStored<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void, boolean] {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  const latest = useRef(value);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem('antly:' + key)
      .then((raw) => {
        if (!alive) return;
        if (raw != null) {
          try {
            const parsed = JSON.parse(raw) as T;
            latest.current = parsed;
            setValue(parsed);
          } catch {}
        }
      })
      .catch(() => {})
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [key]);

  const set = useCallback(
    (v: T | ((p: T) => T)) => {
      const next = typeof v === 'function' ? (v as (p: T) => T)(latest.current) : v;
      latest.current = next;
      setValue(next);
      AsyncStorage.setItem('antly:' + key, JSON.stringify(next)).catch(() => {});
    },
    [key],
  );

  return [value, set, ready];
}

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
