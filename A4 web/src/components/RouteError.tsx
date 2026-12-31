import { RefreshCw, TriangleAlert } from '~/components/icons/glyph';
import { useEffect } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router';

import { isChunkLoadError, reloadOnce } from '~/lib/reload';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/**
 * Shown instead of a page that crashed or whose code could not load (router `errorElement`).
 * `full`: the whole window (the site frame itself failed); otherwise it sits inside the Studio or site frame.
 * A chunk that failed to load (an open tab after a new deploy) reloads the page once by itself.
 */
export function RouteError({ full = false }: { full?: boolean }) {
  const error = useRouteError();
  const chunk = isChunkLoadError(error);

  useEffect(() => {
    if (import.meta.env.DEV) console.error(error);
    if (chunk) reloadOnce();
  }, [chunk, error]);

  const status = isRouteErrorResponse(error) ? error.status : 0;
  const title = status === 404 ? 'Page not found' : chunk ? 'A new version of Seznik is ready' : 'Something went wrong';
  const text =
    status === 404
      ? 'This page isn’t here. It may have moved, or the link has a typo.'
      : chunk
        ? 'This page could not load, usually because the site was just updated or the connection dropped. Reload to get the latest version.'
        : 'This page hit a problem. Reloading usually fixes it.';

  return (
    <div className={`route-error${full ? ' is-full' : ''}`} role="alert">
      <div className="card empty">
        <StoryBox className="route-error-icon" aria-hidden>
          <TriangleAlert size={28} />
        </StoryBox>
        <h1 className="title">{title}</h1>
        <p className="small muted">{text}</p>
        <div className="route-error-actions">
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            <RefreshCw size={17} aria-hidden /> Reload
          </button>
          {/* Plain links (not the router's): a full page load also fetches the newest build. */}
          <a href="/workspace" className="btn btn-ghost">
            Open Workspace
          </a>
          {full ? (
            <a href="/" className="btn btn-ghost">
              Seznik website
            </a>
          ) : null}
        </div>
        {import.meta.env.DEV && error instanceof Error ? <pre className="route-error-detail">{error.message}</pre> : null}
      </div>
    </div>
  );
}
