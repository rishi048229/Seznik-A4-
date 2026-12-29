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

let afterLogin: Href | null = null;

/** A screen to open once the login gate has opened (it does not exist before that). */
export function openAfterLogin(href: Href) {
  afterLogin = href;
}

export function takeAfterLogin(): Href | null {
  const href = afterLogin;
  afterLogin = null;
  return href;
}
