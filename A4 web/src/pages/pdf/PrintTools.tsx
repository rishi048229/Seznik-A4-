import { BookOpen, Contrast, Crop, Grid2x2, Maximize, RotateCw, Scan, Trash2 } from '~/components/icons/glyph';
import { useEffect, useMemo, useState } from 'react';

import { bookletOrder, bookletPdf, cropPdf, deletePages, fitToA4, isA4Size, marginRect, nUpPdf, pageSizeName, rotatePdf, type Margins, type ViewRect } from '@/lib/convert/pdf-pages';
import { parsePageRanges, rasterPagesToPdf } from '@/lib/convert/pdf-tools';
import { Segmented, Toggle } from '~/components/ui';
import { canvasBytes, canvasTextRaster, openPdfjs, renderPdfPage } from '~/lib/pdf/render';

import { OnePdfPage, useOnePdfTool } from './one-pdf';
import { message, usePageImages, type LoadedPdf } from './PageTools';
import { outName } from './parts';

/* ------------------------------------------------------------------ page picker */

/** Page thumbnails to click. `mark` decides how a picked page looks (turned, crossed out…). */
function PagePicker({ pdf, picked, onToggle, mark, hint }: { pdf: LoadedPdf; picked: Set<number>; onToggle?: (i: number) => void; mark?: (i: number, on: boolean) => { rotate?: number; cross?: boolean }; hint?: string }) {
  const thumbs = usePageImages(pdf.bytes, 400, 200);
  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      {hint ? (
        <p className="caption" style={{ padding: '12px 16px 0' }}>
          {hint}
        </p>
      ) : null}
      <div className="pdf-pages">
        {Array.from({ length: pdf.pageCount }, (_, i) => {
          const on = picked.has(i);
          const m = mark?.(i, on) ?? {};
          const info = pdf.pages[i];
          const swap = (m.rotate ?? 0) % 180 !== 0;
          return (
            <button key={i} type="button" className={`pdf-thumb${on ? ' sel' : ''}`} style={{ border: 0, background: 'none', cursor: onToggle ? 'pointer' : 'default' }} onClick={() => onToggle?.(i)} aria-pressed={on}>
              <div className="paper" style={{ aspectRatio: swap ? `${info.height} / ${info.width}` : `${info.width} / ${info.height}`, transition: 'aspect-ratio .25s' }}>
                {thumbs[i] ? (
                  <img
                    src={thumbs[i]}
                    alt={`Page ${i + 1}`}
                    style={
                      swap
                        ? { position: 'absolute', left: '50%', top: '50%', width: `${(info.width / info.height) * 100}%`, maxWidth: 'none', transform: `translate(-50%, -50%) rotate(${m.rotate}deg)`, transition: 'transform .25s' }
                        : { transform: m.rotate ? `rotate(${m.rotate}deg)` : undefined, transition: 'transform .25s', opacity: m.cross ? 0.35 : 1 }
                    }
                  />
                ) : null}
                {m.cross ? (
                  <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: 'var(--danger)' }}>
                    <Trash2 size={30} />
                  </span>
                ) : null}
              </div>
              <span className="num">
                {i + 1}
                <span className="caption" style={{ fontWeight: 400 }}>
                  {' '}
                  · {pageSizeName(info.width, info.height)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const toggleIn = (set: Set<number>, i: number) => {
  const next = new Set(set);
  if (next.has(i)) next.delete(i);
  else next.add(i);
  return next;
};

/* ------------------------------------------------------------------ rotate */

export function RotatePdfTool() {
  const s = useOnePdfTool();
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
  const [which, setWhich] = useState<'all' | 'landscape' | 'portrait' | 'picked'>('all');
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const pdf = s.pdf;
  const turns = (i: number) => {
    if (!pdf) return false;
    const p = pdf.pages[i];
    if (which === 'picked') return picked.has(i);
    if (which === 'all') return true;
    return which === 'landscape' ? p.width > p.height : p.width <= p.height;
  };
  const count = pdf ? Array.from({ length: pdf.pageCount }, (_, i) => i).filter(turns).length : 0;
  const change = <T,>(set: (v: T) => void) => (v: T) => (set(v), s.setResult(null));

  return (
    <OnePdfPage
      state={s}
      onLoaded={() => setPicked(new Set())}
      title="Rotate PDF"
      caption="Turn every page, only the sideways ones, or the pages you pick."
      icon={<RotateCw size={17} />}
      emptyTitle="Upright, every page"
      emptyText="Scans that came out sideways or upside down, fixed in a second. Text stays selectable."
      options={
        <>
          <Segmented label="Turn" value={angle} options={[{ value: 90 as const, label: '↻ Right' }, { value: 180 as const, label: '180°' }, { value: 270 as const, label: '↺ Left' }]} onChange={change(setAngle)} />
          <Segmented
            label="Pages"
            value={which}
            options={[
              { value: 'all' as const, label: 'All' },
              { value: 'landscape' as const, label: 'Sideways' },
              { value: 'portrait' as const, label: 'Upright' },
              { value: 'picked' as const, label: 'Pick' },
            ]}
            onChange={change(setWhich)}
          />
        </>
      }
      action={{
        label: count ? `Turn ${count} ${count === 1 ? 'page' : 'pages'}` : 'No pages to turn',
        busyLabel: 'Turning…',
        disabled: !count,
        onClick: () =>
          void s.run('Turning pages…', async () => {
            if (!pdf) return null;
            const list = Array.from({ length: pdf.pageCount }, (_, i) => i).filter(turns);
            const bytes = await rotatePdf(pdf.bytes, angle, list);
            return { bytes, name: outName(pdf.name, ' rotated'), pageCount: pdf.pageCount };
          }),
      }}
      resultTitle="Pages turned"
      preview={
        pdf ? (
          <PagePicker
            pdf={pdf}
            picked={which === 'picked' ? picked : new Set()}
            onToggle={which === 'picked' ? (i) => (setPicked((cur) => toggleIn(cur, i)), s.setResult(null)) : undefined}
            mark={(i) => ({ rotate: turns(i) ? angle : 0 })}
            hint={which === 'picked' ? 'Click the pages to turn.' : undefined}
          />
        ) : null
      }
    />
  );
}

/* ------------------------------------------------------------------ delete */

export function DeletePagesTool() {
  const s = useOnePdfTool();
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [text, setText] = useState('');
  const pdf = s.pdf;
  const typed = useMemo(() => {
    if (!pdf || !text.trim()) return { pages: [] as number[], error: null as string | null };
    try {
      return { pages: parsePageRanges(text, pdf.pageCount), error: null };
    } catch (e) {
      return { pages: [], error: message(e, 'Check the pages') };
    }
  }, [pdf, text]);
  const all = new Set([...picked, ...typed.pages]);
  const keep = pdf ? pdf.pageCount - all.size : 0;

  return (
    <OnePdfPage
      state={s}
      onLoaded={() => (setPicked(new Set()), setText(''))}
      title="Delete pages"
      caption="Remove blank, repeated or unwanted pages from a PDF."
      icon={<Trash2 size={17} />}
      emptyTitle="Only the pages you need"
      emptyText="Click the pages to remove, or type them. Everything else stays exactly as it was."
      options={
        <>
          <label className="pdf-field">
            Pages to delete (or click them)
            <input type="text" value={text} placeholder="e.g. 2, 5-7" onChange={(e) => (setText(e.target.value), s.setResult(null))} />
          </label>
          {typed.error ? <div className="notice">{typed.error}</div> : null}
          <span className="caption">{all.size ? `${all.size} to delete, ${keep} left` : 'Nothing picked yet'}</span>
        </>
      }
      action={{
        label: all.size ? `Delete ${all.size} ${all.size === 1 ? 'page' : 'pages'}` : 'Pick pages first',
        busyLabel: 'Deleting…',
        disabled: !all.size || keep < 1 || !!typed.error,
        onClick: () =>
          void s.run('Removing pages…', async () => {
            if (!pdf) return null;
            const bytes = await deletePages(pdf.bytes, [...all]);
            return { bytes, name: outName(pdf.name, ' trimmed'), pageCount: keep };
          }),
      }}
      resultTitle="Pages removed"
      preview={pdf ? <PagePicker pdf={pdf} picked={all} onToggle={(i) => (setPicked((cur) => toggleIn(cur, i)), s.setResult(null))} mark={(_, on) => ({ cross: on })} hint="Click a page to delete it; click again to keep it." /> : null}
    />
  );
}

/* ------------------------------------------------------------------ crop */

/** Content box of each page (white edges found at 40 dpi), as margins in mm. */
async function findWhiteMargins(pdf: LoadedPdf, onPage: (done: number, total: number) => void): Promise<Margins[]> {
  const doc = await openPdfjs(pdf.bytes);
  try {
    const out: Margins[] = [];
    for (let i = 0; i < pdf.pageCount; i += 1) {
      const { canvas, widthPt, heightPt } = await renderPdfPage(doc, i, { scale: 40 / 72 });
      const ctx = canvas.getContext('2d')!;
      const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let top = height;
      let bottom = -1;
      let left = width;
      let right = -1;
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const k = (y * width + x) * 4;
          if (data[k] + data[k + 1] + data[k + 2] < 690) {
            if (y < top) top = y;
            if (y > bottom) bottom = y;
            if (x < left) left = x;
            if (x > right) right = x;
          }
        }
      }
      canvas.width = canvas.height = 0;
      const mm = (px: number, total: number, pt: number) => Math.max(0, ((px / total) * pt * 25.4) / 72 - 3);
      out.push(bottom < 0 ? { top: 0, right: 0, bottom: 0, left: 0 } : { top: mm(top, height, heightPt), bottom: mm(height - 1 - bottom, height, heightPt), left: mm(left, width, widthPt), right: mm(width - 1 - right, width, widthPt) });
      onPage(i + 1, pdf.pageCount);
    }
    return out;
  } finally {
    void doc.loadingTask.destroy();
  }
}

export function CropPdfTool() {
  const s = useOnePdfTool();
  const [m, setM] = useState<Margins>({ top: 10, right: 10, bottom: 10, left: 10 });
  const [auto, setAuto] = useState<Margins[] | null>(null);
  const pdf = s.pdf;
  const thumbs = usePageImages(pdf?.bytes ?? null, 1, 420);
  const set = (k: keyof Margins) => (v: number) => {
    setM((cur) => ({ ...cur, [k]: v }));
    setAuto(null);
    s.setResult(null);
  };
  const first = pdf?.pages[0];
  const firstMargins = auto?.[0] ?? m;
  const box: ViewRect | null = first ? marginRect(first, firstMargins) : null;

  return (
    <OnePdfPage
      state={s}
      onLoaded={() => setAuto(null)}
      title="Crop PDF"
      caption="Trim margins and white borders. Cut the same from every page, or let each page trim its own white edges."
      icon={<Crop size={17} />}
      emptyTitle="Less white, bigger print"
      emptyText="Cropping a scan's wide borders makes the text print larger when it is fitted onto A4."
      options={
        <>
          {(['top', 'bottom', 'left', 'right'] as const).map((k) => (
            <label key={k} className="pdf-field">
              {k[0].toUpperCase() + k.slice(1)} · {Math.round(auto ? (auto[0]?.[k] ?? 0) : m[k])} mm{auto ? ' (auto)' : ''}
              <input type="range" min={0} max={60} step={1} value={auto ? Math.round(auto[0]?.[k] ?? 0) : m[k]} onChange={(e) => set(k)(Number(e.target.value))} />
            </label>
          ))}
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!!s.working}
            onClick={() =>
              void (async () => {
                if (!pdf) return;
                await s.run('Finding the white edges…', async (progress) => {
                  setAuto(await findWhiteMargins(pdf, progress));
                  return null;
                });
              })()
            }>
            <Scan size={16} /> Trim white edges automatically
          </button>
        </>
      }
      action={{
        label: 'Crop pages',
        busyLabel: 'Cropping…',
        onClick: () =>
          void s.run('Cropping…', async () => {
            if (!pdf) return null;
            const bytes = await cropPdf(pdf.bytes, (i, view) => marginRect(view, auto ? (auto[i] ?? m) : m));
            return { bytes, name: outName(pdf.name, ' cropped'), pageCount: pdf.pageCount };
          }),
      }}
      honest="Cropping hides the edges; the cut-off parts are still inside the file. To remove private details for good, use Redact."
      resultTitle="Cropped"
      preview={
        pdf && first ? (
          <div className="card" style={{ padding: 16, display: 'grid', justifyItems: 'center', gap: 8 }}>
            <div style={{ position: 'relative', width: 'min(420px, 100%)', aspectRatio: `${first.width} / ${first.height}`, background: '#fff', boxShadow: '0 2px 10px rgba(0,0,0,.15)' }}>
              {thumbs[0] ? <img src={thumbs[0]} alt="Page 1" style={{ width: '100%', height: '100%', display: 'block' }} /> : null}
              {box ? (
                <div
                  style={{
                    position: 'absolute',
                    left: `${(box.x / first.width) * 100}%`,
                    bottom: `${(box.y / first.height) * 100}%`,
                    width: `${(box.width / first.width) * 100}%`,
                    height: `${(box.height / first.height) * 100}%`,
                    outline: '2px dashed var(--green)',
                    boxShadow: '0 0 0 9999px rgba(20,30,25,.45)',
                    transition: 'all .2s',
                  }}
                />
              ) : null}
            </div>
            <span className="caption">Page 1 · the dark part is cut off{auto ? ' (each page trims its own edges)' : ''}</span>
          </div>
        ) : null
      }
    />
  );
}

/* ------------------------------------------------------------------ resize to A4 */

export function FitA4Tool() {
  const s = useOnePdfTool();
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [margin, setMargin] = useState(0);
  const [scaleUp, setScaleUp] = useState(true);
  const pdf = s.pdf;
  const sizes = useMemo(() => {
    if (!pdf) return [];
    const count = new Map<string, number>();
    for (const p of pdf.pages) {
      const name = pageSizeName(p.width, p.height).replace(' (landscape)', '');
      count.set(name, (count.get(name) ?? 0) + 1);
    }
    return [...count.entries()];
  }, [pdf]);
  const notA4 = pdf ? pdf.pages.filter((p) => !isA4Size(p.width, p.height)).length : 0;
  const change = <T,>(set: (v: T) => void) => (v: T) => (set(v), s.setResult(null));

  return (
    <OnePdfPage
      state={s}
      title="Resize to A4"
      caption="Letter, Legal, A3, receipts and odd sizes fitted onto A4 sheets, so nothing is cut off when you print."
      icon={<Maximize size={17} />}
      emptyTitle="Every page on A4"
      emptyText="US Letter and Legal PDFs lose their edges on A4 paper. This scales each page to fit and centres it."
      options={
        <>
          <div className="pdf-stats" style={{ justifyContent: 'flex-start' }}>
            {sizes.map(([name, n]) => (
              <div key={name} className={name === 'A4' ? '' : 'plus'}>
                <b>{n}</b> {name}
              </div>
            ))}
          </div>
          <span className="caption">{notA4 ? `${notA4} of ${pdf?.pageCount} pages are not A4.` : 'Every page is already A4. You can still add a margin or turn them.'}</span>
          <Segmented label="Sheet" value={orientation} options={[{ value: 'auto' as const, label: 'Auto' }, { value: 'portrait' as const, label: 'Upright' }, { value: 'landscape' as const, label: 'Sideways' }]} onChange={change(setOrientation)} />
          <Segmented label="Margin" value={margin} options={[{ value: 0, label: 'None' }, { value: 5, label: '5 mm' }, { value: 10, label: '10 mm' }, { value: 15, label: '15 mm' }]} onChange={change(setMargin)} />
          <Toggle label="Enlarge small pages (A5, receipts) to fill A4" checked={scaleUp} onChange={change(setScaleUp)} />
        </>
      }
      action={{
        label: 'Fit onto A4',
        busyLabel: 'Resizing…',
        onClick: () =>
          void s.run('Resizing pages…', async () => {
            if (!pdf) return null;
            const bytes = await fitToA4(pdf.bytes, { orientation, marginMm: margin, scaleUp }, canvasTextRaster);
            return { bytes, name: outName(pdf.name, ' A4'), pageCount: pdf.pageCount };
          }),
      }}
      honest="Text stays sharp and selectable. Filled forms, stamps and comments become part of the page; links do not work any more."
      resultTitle="Every page is A4"
      preview={pdf ? <PagePicker pdf={pdf} picked={new Set()} /> : null}
    />
  );
}

/* ------------------------------------------------------------------ N-up */

export function NUpTool() {
  const s = useOnePdfTool();
  const [per, setPer] = useState<2 | 4 | 6 | 9>(2);
  const [order, setOrder] = useState<'rows' | 'columns'>('rows');
  const [border, setBorder] = useState(true);
  const pdf = s.pdf;
  const sheets = pdf ? Math.ceil(pdf.pageCount / per) : 0;
  const change = <T,>(set: (v: T) => void) => (v: T) => (set(v), s.setResult(null));

  return (
    <OnePdfPage
      state={s}
      title="2 or 4 pages per sheet"
      caption="Print several pages on one A4 sheet: handouts, notes, slides and long documents on less paper."
      icon={<Grid2x2 size={17} />}
      emptyTitle="Half the paper"
      emptyText="Two pages per sheet keeps text readable; four is good for slides and quick reference."
      options={
        <>
          <Segmented label="Pages on each sheet" value={per} options={[{ value: 2 as const, label: '2' }, { value: 4 as const, label: '4' }, { value: 6 as const, label: '6' }, { value: 9 as const, label: '9' }]} onChange={change(setPer)} />
          <Segmented label="Order" value={order} options={[{ value: 'rows' as const, label: 'Across, then down' }, { value: 'columns' as const, label: 'Down, then across' }]} onChange={change(setOrder)} />
          <Toggle label="Thin border around each page" checked={border} onChange={change(setBorder)} />
          <span className="caption">
            {pdf?.pageCount} pages → <b>{sheets}</b> {sheets === 1 ? 'sheet' : 'sheets'}
          </span>
        </>
      }
      action={{
        label: `Put ${per} on each sheet`,
        busyLabel: 'Arranging…',
        onClick: () =>
          void s.run('Arranging pages…', async () => {
            if (!pdf) return null;
            const bytes = await nUpPdf(pdf.bytes, { perSheet: per, order, border }, canvasTextRaster);
            return { bytes, name: outName(pdf.name, ` ${per}-up`), pageCount: sheets, title: `${per} pages per sheet` };
          }),
      }}
      resultTitle="Arranged"
    />
  );
}

/* ------------------------------------------------------------------ booklet */

export function BookletTool() {
  const s = useOnePdfTool();
  const [gutter, setGutter] = useState(6);
  const pdf = s.pdf;
  const sides = pdf ? bookletOrder(pdf.pageCount).length : 0;

  return (
    <OnePdfPage
      state={s}
      title="Booklet"
      caption="An A5 booklet on A4 sheets: print both sides, fold in half, staple in the middle."
      icon={<BookOpen size={17} />}
      emptyTitle="Fold, staple, done"
      emptyText="Pages are put in booklet order with blanks added where needed, two A5 pages on each side of an A4 sheet."
      options={
        <>
          <Segmented label="Space at the fold" value={gutter} options={[{ value: 0, label: 'None' }, { value: 6, label: '6 mm' }, { value: 12, label: '12 mm' }]} onChange={(v) => (setGutter(v), s.setResult(null))} />
          <span className="caption">
            {pdf?.pageCount} pages → <b>{sides / 2}</b> A4 {sides / 2 === 1 ? 'sheet' : 'sheets'} ({sides} printed sides)
          </span>
        </>
      }
      action={{
        label: 'Make the booklet',
        busyLabel: 'Arranging…',
        onClick: () =>
          void s.run('Putting pages in booklet order…', async () => {
            if (!pdf) return null;
            const bytes = await bookletPdf(pdf.bytes, { gutterMm: gutter }, canvasTextRaster);
            return { bytes, name: outName(pdf.name, ' booklet'), pageCount: sides };
          }),
      }}
      honest="Print double-sided, flipping on the short edge. On a one-sided printer such as the Seznik A4: print pages 1, 3, 5…, put the stack back in turned over, then print 2, 4, 6…"
      resultTitle="Booklet ready"
    />
  );
}

/* ------------------------------------------------------------------ darken for thermal */

/** Grey, darker and cleaner pixels for thermal printing. `darken` 0–1, `clean` 0–1. */
/** Every page redrawn at 200 dpi with the darkening applied, as a picture PDF. */
async function darkenPdf(bytes: Uint8Array, pageCount: number, name: string, opts: DarkenOptions, progress: (done: number, total: number) => void) {
  const doc = await openPdfjs(bytes);
  try {
    const out: { jpeg: Uint8Array; widthPt: number; heightPt: number }[] = [];
    for (let i = 0; i < pageCount; i += 1) {
      const { canvas, widthPt, heightPt } = await renderPdfPage(doc, i, { scale: 200 / 72 });
      const ctx = canvas.getContext('2d')!;
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      darkenPixels(img.data, opts);
      ctx.putImageData(img, 0, 0);
      out.push({ jpeg: await canvasBytes(canvas, 'image/jpeg', 0.85), widthPt, heightPt });
      canvas.width = canvas.height = 0;
      progress(i + 1, pageCount);
    }
    return await rasterPagesToPdf(out, name.replace(/\.pdf$/i, ''));
  } finally {
    void doc.loadingTask.destroy();
  }
}

type DarkenOptions = { darken: number; clean: number; bw: boolean; threshold: number };

function darkenPixels(data: Uint8ClampedArray, opts: DarkenOptions) {
  const gamma = 1 + opts.darken * 1.8;
  const white = 255 - opts.clean * 70;
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v += 1) {
    let x = v >= white ? 255 : (v / white) * 255;
    x = 255 * Math.pow(x / 255, gamma);
    lut[v] = opts.bw ? (x < opts.threshold ? 0 : 255) : x;
  }
  for (let i = 0; i < data.length; i += 4) {
    const g = lut[Math.round(data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114)];
    data[i] = data[i + 1] = data[i + 2] = g;
  }
}

export function GrayscaleTool() {
  const s = useOnePdfTool();
  const [darken, setDarken] = useState(0.45);
  const [clean, setClean] = useState(0.5);
  const [bw, setBw] = useState(false);
  const pdf = s.pdf;
  const thumbs = usePageImages(pdf?.bytes ?? null, 1, 360);
  const change = <T,>(set: (v: T) => void) => (v: T) => (set(v), s.setResult(null));
  const opts = { darken, clean, bw, threshold: 150 };

  return (
    <OnePdfPage
      state={s}
      title="Darken for thermal"
      caption="Black and white pages with bolder text and a clean white background, so faint scans print crisp on a thermal A4 printer."
      icon={<Contrast size={17} />}
      emptyTitle="Crisp on thermal paper"
      emptyText="Thermal printers print black or nothing. Light grey text and coloured backgrounds come out faint or blotchy; this fixes both."
      options={
        <>
          <label className="pdf-field">
            Darker text · {Math.round(darken * 100)}%
            <input type="range" min={0} max={1} step={0.05} value={darken} onChange={(e) => change(setDarken)(Number(e.target.value))} />
          </label>
          <label className="pdf-field">
            Clean background · {Math.round(clean * 100)}%
            <input type="range" min={0} max={1} step={0.05} value={clean} onChange={(e) => change(setClean)(Number(e.target.value))} />
          </label>
          <Toggle label="Pure black and white (no greys)" checked={bw} onChange={change(setBw)} />
        </>
      }
      action={{
        label: 'Darken pages',
        busyLabel: 'Redrawing…',
        onClick: () =>
          void s.run('Redrawing pages…', async (progress) => {
            if (!pdf) return null;
            const bytes = await darkenPdf(pdf.bytes, pdf.pageCount, pdf.name, opts, progress);
            return { bytes, name: outName(pdf.name, ' thermal'), pageCount: pdf.pageCount };
          }),
      }}
      honest="Pages are redrawn as 200 dpi pictures, so text can no longer be selected. Keep the original for editing."
      resultTitle="Ready for thermal paper"
      preview={pdf && thumbs[0] ? <DarkenPreview src={thumbs[0]} opts={opts} /> : null}
    />
  );
}

/** Before / after of page 1 with the current settings. */
function DarkenPreview({ src, opts }: { src: string; opts: { darken: number; clean: number; bw: boolean; threshold: number } }) {
  const [after, setAfter] = useState<{ key: string; url: string } | null>(null);
  const key = `${src}|${opts.darken}|${opts.clean}|${opts.bw}`;
  const { darken, clean, bw, threshold } = opts;
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height);
      darkenPixels(d.data, { darken, clean, bw, threshold });
      ctx.putImageData(d, 0, 0);
      setAfter({ key, url: c.toDataURL('image/jpeg', 0.85) });
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [key, src, darken, clean, bw, threshold]);
  return (
    <div className="card" style={{ padding: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
      {[
        ['Before', src],
        ['After', after?.key === key ? after.url : null],
      ].map(([label, url]) => (
        <div key={label} style={{ display: 'grid', gap: 6, justifyItems: 'center' }}>
          <div style={{ width: '100%', background: '#fff', boxShadow: '0 2px 10px rgba(0,0,0,.15)', minHeight: 120 }}>{url ? <img src={url} alt={`${label}, page 1`} style={{ width: '100%', display: 'block' }} /> : null}</div>
          <span className="caption">{label}</span>
        </div>
      ))}
    </div>
  );
}
