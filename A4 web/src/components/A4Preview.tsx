import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** 210 mm at 96 dpi: the width the browser prints an A4 page at. */
const A4_WIDTH = 794;
const A4_HEIGHT = 1123;

/**
 * Live preview of a print document: the HTML in a sandboxed frame at true A4 width,
 * scaled down to fit. Pages run on as one long sheet, as they do on the phone preview.
 */
export function A4Preview({ html, maxHeight }: { html: string; maxHeight?: number }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(0.6);
  const [height, setHeight] = useState(A4_HEIGHT);
  // Debounce typing so the frame does not reload on every key press.
  const [shown, setShown] = useState(html);

  useEffect(() => {
    const timer = setTimeout(() => setShown(html), 180);
    return () => clearTimeout(timer);
  }, [html]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      setScale(Math.min(1, width / A4_WIDTH));
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  function measure() {
    const doc = frameRef.current?.contentDocument;
    if (!doc?.documentElement) return;
    const next = Math.max(A4_HEIGHT, doc.documentElement.scrollHeight, doc.body?.scrollHeight ?? 0);
    setHeight(next);
  }

  function onLoad() {
    measure();
    const doc = frameRef.current?.contentDocument;
    doc?.fonts?.ready.then(measure);
    Array.from(doc?.images ?? []).forEach((image) => image.addEventListener('load', measure));
  }

  const pages = Math.max(1, Math.round(height / A4_HEIGHT));

  return (
    <div className="a4-stage" ref={stageRef} style={maxHeight ? { maxHeight, overflow: 'auto' } : undefined}>
      <div style={{ height: height * scale, width: A4_WIDTH * scale, margin: '0 auto' }}>
        <div className="a4-frame-wrap" style={{ width: A4_WIDTH, transform: `scale(${scale})` }}>
          <iframe
            ref={frameRef}
            title="A4 preview"
            className="a4-frame"
            sandbox="allow-same-origin"
            srcDoc={shown}
            onLoad={onLoad}
            style={{ width: A4_WIDTH, height }}
          />
        </div>
      </div>
      <p className="caption" style={{ textAlign: 'center', marginTop: 10 }}>
        About {pages} {pages === 1 ? 'page' : 'pages'} · A4 · preview
      </p>
    </div>
  );
}
