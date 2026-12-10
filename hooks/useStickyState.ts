import { useCallback, useMemo, useSyncExternalStore } from 'react';

const STICKY_CHANGE_EVENT = 'apiao-sticky-state-change';
const getServerSnapshot = () => null;

/**
 * Menyinkronkan state React dengan window.localStorage tanpa memanggil setState di dalam useEffect
 * (bebas cascading render & mematuhi aturan React 19 / React Compiler).
 * Saat SSR & hydration pertama, getServerSnapshot selalu mengembalikan defaultValue.
 */
export function useStickyState<T>(
  defaultValue: T,
  key: string,
  serialize: (value: T) => string = JSON.stringify,
  deserialize: (str: string) => T = JSON.parse,
): [T, (next: T | ((prev: T) => T)) => void] {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (typeof window === 'undefined') return () => {};
      const onStorage = (e: StorageEvent) => {
        if (e.key === null || e.key === key) onStoreChange();
      };
      const onCustom = (e: Event) => {
        const detail = (e as CustomEvent<string>).detail;
        if (!detail || detail === key) onStoreChange();
      };
      window.addEventListener('storage', onStorage);
      window.addEventListener(STICKY_CHANGE_EVENT, onCustom);
      return () => {
        window.removeEventListener('storage', onStorage);
        window.removeEventListener(STICKY_CHANGE_EVENT, onCustom);
      };
    },
    [key],
  );

  const getRawSnapshot = useCallback(() => {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }, [key]);

  const raw = useSyncExternalStore(subscribe, getRawSnapshot, getServerSnapshot);

  const value = useMemo<T>(() => {
    if (raw === null) return defaultValue;
    try {
      return deserialize(raw);
    } catch (e) {
      console.error(`Gagal melakukan parse localStorage untuk key "${key}":`, e);
      return defaultValue;
    }
  }, [raw, defaultValue, key, deserialize]);

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      if (typeof window === 'undefined') return;
      let current: T = defaultValue;
      try {
        const existingRaw = window.localStorage.getItem(key);
        if (existingRaw !== null) {
          current = deserialize(existingRaw);
        }
      } catch {
        current = defaultValue;
      }

      const resolved = typeof next === 'function' ? (next as (prev: T) => T)(current) : next;
      try {
        window.localStorage.setItem(key, serialize(resolved));
        window.dispatchEvent(new CustomEvent(STICKY_CHANGE_EVENT, { detail: key }));
      } catch (e) {
        console.error(`Gagal menyimpan localStorage untuk key "${key}":`, e);
      }
    },
    [key, defaultValue, serialize, deserialize],
  );

  return [value, setValue];
}

export function clearStickyKeys(keys: string[]): void {
  if (typeof window === 'undefined') return;
  for (const key of keys) {
    try {
      window.localStorage.removeItem(key);
      window.dispatchEvent(new CustomEvent(STICKY_CHANGE_EVENT, { detail: key }));
    } catch {
      // ignore storage quota / privacy errors
    }
  }
}
