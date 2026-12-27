/**
 * Recovering from a page's code that failed to load. After a deploy, a tab that was left open still asks for the old
 * build's chunk names, which no longer exist; a flaky connection can drop one too. One reload fetches the new build.
 * The time of the last automatic reload is kept for the tab, so a chunk that keeps failing shows the error page
 * instead of reloading forever.
 */
const KEY = 'a4.chunk-reload-at';
const WINDOW_MS = 30_000;

/** True for the errors browsers throw when a dynamic import() or a modulepreload cannot be fetched. */
export function isChunkLoadError(error: unknown) {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? '');
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported|Unable to preload CSS|ChunkLoadError|Loading chunk/i.test(text);
}

/** Reloads the page unless this tab already did so in the last 30 seconds. Returns whether it reloads. */
export function reloadOnce() {
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < WINDOW_MS) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // No sessionStorage (private mode quirks): never reload automatically, the error page still offers a button.
    return false;
  }
  window.location.reload();
  return true;
}

/** Vite fires `vite:preloadError` when a chunk or its CSS fails to load; reload once to pick up the new build. */
export function recoverFromStaleChunks() {
  window.addEventListener('vite:preloadError', (event) => {
    if (reloadOnce()) event.preventDefault();
  });
}
