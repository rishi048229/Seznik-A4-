import { useSyncExternalStore } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';
export type Scheme = 'light' | 'dark';

const KEY = 'a4.theme';
const media = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();

function readMode(): ThemeMode {
  const saved = localStorage.getItem(KEY);
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

let mode = readMode();

function resolve(next: ThemeMode): Scheme {
  if (next !== 'system') return next;
  return media.matches ? 'dark' : 'light';
}

function paint() {
  document.documentElement.dataset.theme = resolve(mode);
  listeners.forEach((listener) => listener());
}

media.addEventListener('change', () => {
  if (mode === 'system') paint();
});

export function useScheme(): Scheme {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => resolve(mode)
  );
}

/**
 * Switch theme with a ripple: the new colours grow out of the button that was pressed,
 * like the phone app's theme-ripple. Falls back to an instant switch where the
 * View Transitions API is missing or the person prefers reduced motion.
 */
export function setThemeMode(next: ThemeMode, from?: { x: number; y: number }) {
  const apply = () => {
    mode = next;
    if (next === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, next);
    paint();
  };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduced || resolve(next) === resolve(mode)) {
    apply();
    return;
  }

  const x = from?.x ?? window.innerWidth - 60;
  const y = from?.y ?? 34;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const transition = document.startViewTransition(apply);
  void transition.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 620, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }
    );
  });
}

export function toggleTheme(event?: { clientX: number; clientY: number; currentTarget: EventTarget | null }) {
  let from: { x: number; y: number } | undefined;
  const target = event?.currentTarget;
  if (target instanceof HTMLElement) {
    const box = target.getBoundingClientRect();
    from = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  }
  setThemeMode(resolve(mode) === 'dark' ? 'light' : 'dark', from);
}
