import { useEffect, useState } from 'react';

import { sectionOf } from '@/lib/sections';
import { TIP_MS, waitPage, type PageShape, type WaitTip } from '@/lib/wait-tips';

import './page-loading.css';

/** One thing people can do with the app, then the next one. Starts anywhere in the list, so short waits differ too. */
export function WaitTips({ tips }: { tips: readonly WaitTip[] }) {
  const [at, setAt] = useState(() => Math.floor(Math.random() * tips.length));
  useEffect(() => {
    const t = window.setInterval(() => setAt((n) => n + 1), TIP_MS);
    return () => window.clearInterval(t);
  }, []);
  const tip = tips[at % tips.length];
  return (
    <div className="wait-tips" aria-hidden>
      <div key={at}>
        <b>{tip.title}</b>
        <span>{tip.text}</span>
      </div>
    </div>
  );
}

/** Long waits: a page comes out of a printer, a few lines at a time. */
export function PageFeed() {
  return (
    <div className="page-feed" aria-hidden>
      <div className="page-feed-slot" />
      <div className="page-feed-mouth">
        <div className="page-feed-sheet"><b /><i /><i /><i /><em /><i /><i /></div>
      </div>
    </div>
  );
}

const COUNT: Record<PageShape, number> = { picker: 12, shelf: 8, editor: 5, rows: 6 };

/** Shown while a page's code loads: the outline of that page under its real name. `outline` is for the workspace only. */
export function PageLoading({ pathname, outline }: { pathname: string; outline: boolean }) {
  if (!outline) {
    return (
      <div className="page-wait" role="status" aria-live="polite">
        <i />
        <span className="sr-only">Loading…</span>
      </div>
    );
  }
  const page = waitPage(pathname);
  return (
    <div className="page-outline" role="status" aria-live="polite">
      <span className="sr-only">{page.title ? `Opening ${page.title}` : 'Opening the page'}</span>
      <div className="page-head" data-section={sectionOf(pathname)} aria-hidden>
        <i className="bone back" />
        <div className="grow">
          {page.eyebrow ? <p className="page-eyebrow">{page.eyebrow}</p> : null}
          {page.title ? <p className="title">{page.title}</p> : <i className="bone name" />}
        </div>
      </div>
      <WaitTips tips={page.tips} />
      <div className={`page-shape is-${page.shape}`} aria-hidden>
        {page.shape === 'picker' ? <i className="bone search" /> : null}
        <div className="page-bones">
          {Array.from({ length: COUNT[page.shape] }, (_, i) => <i key={i} className="bone" />)}
        </div>
        {page.shape === 'editor' ? <i className="bone sheet" /> : null}
        <span className="print-line" />
      </div>
    </div>
  );
}
