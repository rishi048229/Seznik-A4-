/**
 * A real render of a canvas page on the website: the same HTML the printer gets (pageSnippet),
 * in a shadow root so its styles stay inside, scaled to the width asked for. Used for template
 * thumbnails (drawn only once they scroll into view) and the full-size preview.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { pageSnippet } from '@/lib/canvas/html';
import type { Doc } from '@/lib/canvas/types';

/** CSS px per mm. */
const PX_MM = 96 / 25.4;

const snippets = new Map<string, { html: string; css: string }>();
function snippetFor(doc: Doc, pageIndex: number) {
  const key = `${doc.id}:${pageIndex}`;
  let s = snippets.get(key);
  if (!s) {
    s = pageSnippet(doc, pageIndex);
    if (snippets.size > 400) snippets.clear();
    snippets.set(key, s);
  }
  return s;
}

export function PageView({ doc, pageIndex = 0, width, lazy = false, className }: { doc: Doc; pageIndex?: number; width: number; lazy?: boolean; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(!lazy);
  const scale = width / (doc.w * PX_MM);
  const height = doc.h * PX_MM * scale;

  useEffect(() => {
    if (visible || !host.current) return;
    const node = host.current;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '300px' },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [visible]);

  useLayoutEffect(() => {
    const node = host.current;
    if (!node || !visible) return;
    const root = node.shadowRoot ?? node.attachShadow({ mode: 'open' });
    const { html, css } = snippetFor(doc, pageIndex);
    root.innerHTML = `<style>:host{display:block;overflow:hidden}.wrap{transform-origin:0 0;transform:scale(${scale});width:${doc.w}mm;height:${doc.h}mm}${css}</style><div class="wrap">${html}</div>`;
  }, [doc, pageIndex, scale, visible]);

  return <div ref={host} className={className} style={{ width, height, background: '#fff' }} aria-hidden />;
}
