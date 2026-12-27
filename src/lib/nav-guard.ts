import { type Href, router } from 'expo-router';

/** Two presses this close together that open the same page are one double tap. */
const WINDOW_MS = 650;

let installed = false;

/**
 * `router.push` always adds a screen, so a double tap on any button used to open the page twice. Every push goes
 * through here and a repeat of the same page within a moment is dropped. expo-router assigns its functions onto the
 * shared `router` object each time the root mounts, so this is an accessor that wraps whatever was assigned last.
 */
export function installNavGuard() {
  if (installed) return;
  installed = true;
  let raw = router.push;
  let last = '';
  let at = 0;
  const guarded: typeof router.push = (href, options) => {
    const key = typeof href === 'string' ? href : JSON.stringify(href);
    const now = Date.now();
    if (key === last && now - at < WINDOW_MS) return;
    raw(href, options);
    last = key;
    at = now;
  };
  Object.defineProperty(router, 'push', {
    configurable: true,
    enumerable: true,
    get: () => guarded,
    set: (next: typeof router.push) => {
      raw = next;
    },
  });
}

type RouteState = { index?: number; routes: { name: string; state?: unknown }[] };
type NavigationRef = { isReady: () => boolean; getRootState: () => unknown };

let navigation: NavigationRef | null = null;

/** The root layout hands over its navigation container, so plain functions can see what is on the stack. */
export function setNavigationRef(ref: NavigationRef | null) {
  navigation = ref;
}

/** The names on the app's stack, bottom first ("(tabs)", "account", "auth/index"). */
function stackNames(): string[] {
  let state = navigation?.isReady() ? (navigation.getRootState() as RouteState | undefined) : undefined;
  while (state && !state.routes.some((route) => route.name === '(tabs)')) {
    state = state.routes[state.index ?? state.routes.length - 1]?.state as RouteState | undefined;
  }
  return state?.routes.map((route) => route.name) ?? [];
}

const isSignInScreen = (name: string) => name === 'welcome' || name === 'auth' || name.startsWith('auth/');

/** Signing in is finished: take every sign-in screen off the stack, so Back never returns to one. */
export function leaveAuth(href: '/account') {
  const names = stackNames();
  let count = 0;
  while (count < names.length && isSignInScreen(names[names.length - 1 - count])) count += 1;
  const below = names[names.length - 1 - count];
  if (count > 0 && below === 'account') {
    router.dismiss(count);
    return;
  }
  if (count > 1) router.dismiss(count - 1);
  router.replace(href as Href);
}
