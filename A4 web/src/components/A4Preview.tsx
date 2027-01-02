import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { MARK_MM, markSvg } from '@/lib/page-mark';

import { markFor } from '~/lib/page-mark';
import { pageMargins } from '~/lib/printer/margins';
import { useSync } from '~/lib/sync/manager';

const MARK_PICTURE = `data:image/svg+xml,${encodeURIComponent(markSvg())}`;

/** 210 mm at 96 dpi: the width the browser prints an A4 page at. */
const A4_WIDTH = 794;
const A4_HEIGHT = 1123;

/**
 * Landscape layouts (certificates, sideways signs) are drawn turned 90° inside a portrait page (`.page > .turn`),
 * because that is how they print. On screen they are shown upright, so names can be read without tilting your head.
 */
const TURNED = /class="turn"/;
/** A document that asks for a sideways sheet itself (`@page { size: A4 landscape }`): a wide frame, nothing to turn. */
const LANDSCAPE = /@page\s*\{[^}]*size\s*:[^;}]*landscape/i;
const UNTURN = '.page{width:auto!important;height:auto!important}.turn{position:relative!important;transform:none!important}';

/**
 * The document as the preview frame shows it: the @page margins become padding around the content (the print
 * dialog adds them as blank paper, a frame does not), and turned landscape layouts stand upright.
 */
function previewDoc(html: string, turned: boolean) {
  const m = pageMargins(html);
  const margins = turned ? { top: m.left, right: m.top, bottom: m.right, left: m.bottom } : m;
  const css = `<style data-a4-preview>:root{--hf:0pt!important;--flat:1}html{padding:${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm!important;box-sizing:border-box!important}${turned ? UNTURN : ''}</style>`;
  return /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `${css}</head>`) : css + html;
}

/**
 * Live preview of a print document: the HTML in a sandboxed frame at true A4 width (with its page margins),
 * scaled down to fit. Pages run on as one long sheet, as they do on the phone preview.
 */
/** A box in the document that must not overflow (a visiting card): when its content is cut off, say so. */
export type FitCheck = { selector: string; message: string };

export function A4Preview({ html, maxHeight, fit }: { html: string; maxHeight?: number; fit?: FitCheck }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [stageWidth, setStageWidth] = useState(A4_WIDTH * 0.6);
  // Debounce typing so the frame does not reload on every key press.
  const [shown, setShown] = useState(html);
  const turned = TURNED.test(shown);
  const wide = turned || LANDSCAPE.test(shown);
  const pageWidth = wide ? A4_HEIGHT : A4_WIDTH;
  const pageHeight = wide ? A4_WIDTH : A4_HEIGHT;
  // Read again when the plan changes.
  useSync();
  const mark = markFor(shown);
  const [measured, setMeasured] = useState(0);
  const [clipped, setClipped] = useState(false);
  const height = Math.max(pageHeight, measured);
  const scale = Math.min(1, stageWidth / pageWidth);

  useEffect(() => {
    const timer = setTimeout(() => setShown(html), 180);
    return () => clearTimeout(timer);
  }, [html]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(([entry]) => setStageWidth(entry.contentRect.width));
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  /** The content's own height (the frame's scrollHeight never drops below the frame, so a shorter document would keep the old height). */
  function measure() {
    const doc = frameRef.current?.contentDocument;
    const view = doc?.defaultView;
    if (!doc?.body || !view) return;
    let bottom = doc.body.getBoundingClientRect().bottom;
    for (const child of Array.from(doc.body.children)) bottom = Math.max(bottom, child.getBoundingClientRect().bottom);
    bottom += view.scrollY;
    const after = parseFloat(view.getComputedStyle(doc.body).marginBottom) + parseFloat(view.getComputedStyle(doc.documentElement).paddingBottom);
    setMeasured(Math.ceil(bottom + (Number.isFinite(after) ? after : 0)));
    const box = fit ? doc.querySelector<HTMLElement>(fit.selector) : null;
    setClipped(Boolean(box && (box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1)));
  }

  function onLoad() {
    measure();
    const doc = frameRef.current?.contentDocument;
    doc?.fonts?.ready.then(measure);
    Array.from(doc?.images ?? []).forEach((image) => image.addEventListener('load', measure));
  }

  const pages = Math.max(1, Math.round(height / pageHeight));

  return (
    <>
      {fit && clipped ? (
        <p className="notice a4-fit-warning" role="status">
          {fit.message}
        </p>
      ) : null}
      <div className="a4-stage" ref={stageRef} style={maxHeight ? { maxHeight, overflow: 'auto' } : undefined}>
        <div style={{ height: height * scale, width: pageWidth * scale, margin: '0 auto' }}>
          <div className="a4-frame-wrap" style={{ width: pageWidth, transform: `scale(${scale})` }}>
            <iframe
              ref={frameRef}
              title="A4 preview"
              className="a4-frame"
              sandbox="allow-same-origin"
              srcDoc={previewDoc(shown, turned)}
              onLoad={onLoad}
              style={{ width: pageWidth, height }}
            />
            {mark ? (
              <img
                src={MARK_PICTURE}
                alt="Powered by Seznik A4"
                style={{ position: 'absolute', left: '50%', bottom: `${MARK_MM.edge}mm`, width: `${MARK_MM.width}mm`, maxWidth: 'none', transform: 'translateX(-50%)', pointerEvents: 'none' }}
              />
            ) : null}
          </div>
        </div>
        <p className="caption" style={{ textAlign: 'center', marginTop: 10 }}>
          {turned ? `A4 landscape · shown upright, prints turned on the sheet` : `About ${pages} ${pages === 1 ? 'page' : 'pages'} · A4${wide ? ' landscape' : ''} · preview`}
        </p>
      </div>
    </>
  );
}
