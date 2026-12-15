import AsyncStorage from '@/lib/sync/synced-storage';
import { useEffect, useState } from 'react';

/** The design last picked for a form (e.g. 'rent-receipt'), remembered on this phone. */
export function useTemplateChoice<T extends string>(form: string, fallback: T, allowed: readonly T[]) {
  const key = `a4.template.${form}`;
  const [value, setValue] = useState<T>(fallback);

  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(key)
      .then((raw) => {
        if (alive && raw && (allowed as readonly string[]).includes(raw)) setValue(raw as T);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [key, allowed]);

  function choose(next: T) {
    setValue(next);
    void AsyncStorage.setItem(key, next).catch(() => undefined);
  }

  return [value, choose] as const;
}
