import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const A4_W = 794;
const A4_H = 1123;

/** The real printed HTML in a sandboxed frame at true A4 width, scaled to the width it is given. Shows page one. */
export function A4Frame({ html, title = 'A4 preview' }: { html: string; title?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [shown, setShown] = useState(html);

  useEffect(() => {
    const t = setTimeout(() => setShown(html), 140);
    return () => clearTimeout(t);
  }, [html]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = w ? w / A4_W : 0.4;
  return (
    <div ref={box} className="s9-a4" style={{ height: w ? Math.round(A4_H * scale) : undefined }}>
      <iframe title={title} sandbox="allow-same-origin" srcDoc={shown} tabIndex={-1} style={{ width: A4_W, height: A4_H, transform: `scale(${scale})` }} />
    </div>
  );
}
