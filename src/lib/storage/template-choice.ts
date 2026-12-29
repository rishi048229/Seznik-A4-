import AsyncStorage from '@/lib/sync/synced-storage';
import { useEffect, useState } from 'react';

import { rememberedDesign } from '@/lib/canvas/plan';
import { useSync } from '@/lib/sync/manager';

/**
 * The design last picked for a form (e.g. 'rent-receipt'), remembered on this phone. `options` says which ones are
 * Plus designs: without Plus a remembered one falls back to `fallback` until Plus is back.
 */
export function useTemplateChoice<T extends string>(form: string, fallback: T, allowed: readonly T[], options: readonly { value: T; premium?: boolean }[]) {
  const plan = useSync().user?.plan;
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

  return [rememberedDesign(options, value, fallback, plan), choose] as const;
}
