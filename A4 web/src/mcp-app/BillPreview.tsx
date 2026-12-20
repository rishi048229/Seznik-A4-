import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** 210 mm at 96 dpi: the width the browser lays out an A4 page at. */
const A4_W = 794;
const A4_H = 1123;

/**
 * The real bill page (billHtml) in a sandboxed frame at true A4 width, scaled to the space it has.
 * No scripts run in the frame; same-origin only so its height can be read for the page count.
 * With `fit`, the width shrinks further so the page also fits `maxHeight` (inline cards).
 */
export function BillPreview({ html, maxWidth, maxHeight, onPages }: { html: string; maxWidth?: number; maxHeight?: number; onPages?: (pages: number) => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [width, setWidth] = useState(maxWidth ?? 320);
  const [height, setHeight] = useState(A4_H);
  // Typing changes the HTML on every key: reload the frame a moment after the last change.
  const [shown, setShown] = useState(html);
  useEffect(() => {
    const t = setTimeout(() => setShown(html), 160);
    return () => clearTimeout(t);
  }, [html]);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const measure = () => {
    const doc = frameRef.current?.contentDocument;
    if (!doc?.documentElement) return;
    const h = Math.max(A4_H, doc.documentElement.scrollHeight, doc.body?.scrollHeight ?? 0);
    setHeight(h);
    onPages?.(Math.max(1, Math.round(h / A4_H)));
  };

  let pageW = Math.min(width, maxWidth ?? width);
  if (maxHeight) pageW = Math.min(pageW, Math.floor((maxHeight * A4_W) / A4_H));
  const scale = Math.max(0.05, pageW / A4_W);

  return (
    <div className="szw-stage" ref={stageRef}>
      <div className="szw-sheet" style={{ width: pageW, height: Math.round(A4_H * scale) }}>
        <iframe
          ref={frameRef}
          title="Bill preview"
          sandbox="allow-same-origin"
          srcDoc={shown}
          onLoad={measure}
          tabIndex={-1}
          style={{ width: A4_W, height, transform: `scale(${scale})` }}
        />
      </div>
    </div>
  );
}
