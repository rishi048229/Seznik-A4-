import { createElement, lazy, useState, type ComponentType } from 'react';

export type LazyPage = ComponentType & { preload: () => Promise<void> };

/**
 * A named export as its own chunk: `page(() => import('./X'), 'X')`. `preload()` fetches the code early (the sidebar
 * calls it when a link is pointed at); a page whose code is already here opens at once, without the loading screen.
 */
export function page<M extends Record<string, unknown>>(load: () => Promise<M>, name: keyof M & string): LazyPage {
  let ready: ComponentType | null = null;
  const fetchPage = async () => {
    ready = (await load())[name] as ComponentType;
    return { default: ready };
  };
  const Lazy = lazy(fetchPage);
  function Page() {
    // Chosen once: swapping the component later would remount the page.
    const [Shown] = useState<ComponentType>(() => ready ?? Lazy);
    return createElement(Shown);
  }
  return Object.assign(Page, { preload: () => (ready ? Promise.resolve() : fetchPage().then(() => undefined, () => undefined)) });
}
