import { lazy, type ComponentType } from 'react';

/** React.lazy for a named export, so every page is its own chunk: `page(() => import('./X'), 'X')`. */
export function page<M extends Record<string, unknown>>(load: () => Promise<M>, name: keyof M & string) {
  return lazy(async () => ({ default: (await load())[name] as ComponentType }));
}
