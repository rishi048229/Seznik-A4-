import { FileImage, GripVertical, ImagePlus, RotateCw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { imageLayout, imagesToPdf, type ImagesToPdfOptions } from '@/lib/convert/pdf-tools';
import { Segmented } from '~/components/ui';
import { prepareImage, type PreparedImage } from '~/lib/pdf/images';
import { sizeLabel } from '~/lib/pdf/render';
import { useToolUsage } from '~/lib/tools-usage';

import { DropArea, FileChip, Honest, PdfResult, Progress, ToolFrame, useCharge, useToastLine, type ResultFile } from './parts';

const MAX_IMAGES = 100;

type Item = PreparedImage & { key: string; turn: number };

/** Turns an image a quarter clockwise (re-drawn as JPEG/PNG), keeping the original for the list thumbnail. */
async function turned(img: PreparedImage, turn: number): Promise<PreparedImage> {
  if (!turn) return img;
  const bitmap = await createImageBitmap(new Blob([img.bytes as BlobPart]));
  const canvas = document.createElement('canvas');
  const swap = turn % 180 !== 0;
  canvas.width = swap ? bitmap.height : bitmap.width;
  canvas.height = swap ? bitmap.width : bitmap.height;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((turn * Math.PI) / 180);
  ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
  bitmap.close();
  const type = img.format === 'png' ? 'image/png' : 'image/jpeg';
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.92));
  const out = { ...img, bytes: new Uint8Array(await blob!.arrayBuffer()), width: canvas.width, height: canvas.height };
  canvas.width = canvas.height = 0;
  return out;
}

/** /pdf/images: photos and scans on A4 pages. */
export function ImagesToPdf() {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState<{ done: number; total: number } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [perPage, setPerPage] = useState<1 | 2 | 4 | 6 | 9>(1);
  const [fit, setFit] = useState<'fit' | 'fill'>('fit');
  const [marginMm, setMargin] = useState(10);
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [result, setResult] = useState<ResultFile | null>(null);
  const [making, setMaking] = useState(false);
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null);
  const charge = useCharge(tool, 'convert', String(result?.bytes.length ?? 0) + (result?.name ?? ''), say);

  useEffect(() => () => items.forEach((i) => URL.revokeObjectURL(i.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  async function add(files: File[]) {
    const pictures = files.slice(0, Math.max(0, MAX_IMAGES - items.length));
    const errs: string[] = [];
    if (files.length > pictures.length) errs.push(`Up to ${MAX_IMAGES} images at a time.`);
    setLoading({ done: 0, total: pictures.length });
    const ready: Item[] = [];
    for (const [i, file] of pictures.entries()) {
      try {
        ready.push({ ...(await prepareImage(file)), key: `${Date.now()}-${i}-${file.name}`, turn: 0 });
      } catch (e) {
        errs.push(e instanceof Error ? e.message : `${file.name} could not be read.`);
      }
      setLoading({ done: i + 1, total: pictures.length });
    }
    setLoading(null);
    setErrors(errs);
    setResult(null);
    setItems((cur) => [...cur, ...ready]);
  }

  const options: ImagesToPdfOptions = { perPage, fit, marginMm, orientation, title: items[0]?.name.replace(/\.[^.]+$/, '') };
  const shown = useMemo(() => items.map((i) => (i.turn % 180 ? { width: i.height, height: i.width } : { width: i.width, height: i.height })), [items]);
  const layout = useMemo(() => (items.length ? imageLayout(shown, options) : []), [shown, perPage, fit, marginMm, orientation]); // eslint-disable-line react-hooks/exhaustive-deps

  async function make() {
    setMaking(true);
    try {
      const prepared = await Promise.all(items.map((i) => turned(i, i.turn)));
      const bytes = await imagesToPdf(prepared, options);
      const base = items.length === 1 ? items[0].name.replace(/\.[^.]+$/, '') : `${items.length} images`;
      setResult({ bytes, name: `${base}.pdf`, pageCount: layout.length });
    } catch (e) {
      say(e instanceof Error ? e.message : 'Could not make the PDF');
    } finally {
      setMaking(false);
    }
  }

  function move(from: number, to: number) {
    setItems((cur) => {
      const next = [...cur];
      const [x] = next.splice(from, 1);
      next.splice(to > from ? to - 1 : to, 0, x);
      return next;
    });
    setResult(null);
  }

  return (
    <ToolFrame title="Images to PDF" caption="Photos, scans and screenshots on A4 pages: one per page or a neat grid." kind="convert" tool={tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          <DropArea accept="image/*,.heic,.heif" multiple onFiles={(f) => void add(f)} title={items.length ? 'Add more images' : 'Drop photos here'} hint="JPG, PNG, WebP, GIF, BMP; HEIC where your browser opens it" types={['JPG', 'PNG', 'WEBP', 'HEIC']} icon={<ImagePlus size={28} />} compact={items.length > 0} />
          {loading ? <Progress label="Reading images…" done={loading.done} total={loading.total} /> : null}
          {errors.map((e) => (
            <div key={e} className="notice">
              {e}
            </div>
          ))}
          {items.length ? (
            <div className="pdf-files" onDragEnd={() => setDrag(null)}>
              {items.map((item, index) => (
                <FileChip
                  key={item.key}
                  name={item.name}
                  meta={`${item.width}×${item.height} · ${sizeLabel(item.bytes.length)}`}
                  thumb={item.url}
                  grip={<GripVertical size={16} />}
                  draggable
                  className={`pdf-file${drag?.from === index ? ' dragging' : ''}${drag && drag.over === index && drag.from !== index ? ' drop-before' : ''}`}
                  onDragStart={() => setDrag({ from: index, over: index })}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (drag && drag.over !== index) setDrag({ ...drag, over: index });
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (drag) move(drag.from, index);
                    setDrag(null);
                  }}
                  actions={
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Turn ${item.name}`}
                      onClick={() => {
                        setItems((cur) => cur.map((x) => (x.key === item.key ? { ...x, turn: (x.turn + 90) % 360 } : x)));
                        setResult(null);
                      }}>
                      <RotateCw size={16} />
                    </button>
                  }
                  onRemove={() => {
                    URL.revokeObjectURL(item.url);
                    setItems((cur) => cur.filter((x) => x.key !== item.key));
                    setResult(null);
                  }}
                />
              ))}
              <span className="caption">Drag to change the order.</span>
            </div>
          ) : null}

          {items.length ? (
            <div className="card pdf-card">
              <h3>Layout</h3>
              <Segmented label="Images per page" value={perPage} options={[1, 2, 4, 6, 9] as const} onChange={(v) => (setPerPage(v), setResult(null))} />
              <Segmented label="Size in the box" value={fit} options={[{ value: 'fit' as const, label: 'Whole image' }, { value: 'fill' as const, label: 'Fill the box' }]} onChange={(v) => (setFit(v), setResult(null))} />
              <Segmented label="Margins" value={marginMm} options={[{ value: 0, label: 'None' }, { value: 5, label: 'Small' }, { value: 10, label: 'Normal' }, { value: 20, label: 'Wide' }]} onChange={(v) => (setMargin(v), setResult(null))} />
              <Segmented label="Page" value={orientation} options={[{ value: 'auto' as const, label: 'Auto' }, { value: 'portrait' as const, label: 'Upright' }, { value: 'landscape' as const, label: 'Sideways' }]} onChange={(v) => (setOrientation(v), setResult(null))} />
              <button type="button" className="btn btn-primary pdf-convert-btn" disabled={making || !!loading} onClick={() => void make()}>
                <FileImage size={19} /> {making ? 'Making your PDF…' : `Make PDF · ${layout.length} ${layout.length === 1 ? 'page' : 'pages'}`}
              </button>
            </div>
          ) : (
            <Honest>Phone photos are turned upright automatically. Pictures stay in this browser.</Honest>
          )}
        </div>

        <div className="pdf-main">
          {result ? (
            <PdfResult file={result} charge={charge} onReset={() => setResult(null)} />
          ) : items.length ? (
            <div className="pdf-pages big">
              {layout.map((page, p) => (
                <div key={p} className="pdf-thumb" style={{ animationDelay: `${p * 30}ms` }}>
                  <div className="paper" style={{ aspectRatio: `${page.width} / ${page.height}`, display: 'block' }}>
                    {page.boxes.map(({ image, box, draw }) => {
                      const it = items[image];
                      const pct = (v: number, of: number) => `${(v / of) * 100}%`;
                      const swap = it.turn % 180 !== 0;
                      return (
                        <div key={image} style={{ position: 'absolute', left: pct(box.x, page.width), bottom: pct(box.y, page.height), width: pct(box.w, page.width), height: pct(box.h, page.height), overflow: 'hidden' }}>
                          <img
                            src={it.url}
                            alt=""
                            style={{
                              position: 'absolute',
                              left: pct(draw.x - box.x + (swap ? (draw.w - draw.h) / 2 : 0), box.w),
                              bottom: pct(draw.y - box.y + (swap ? (draw.h - draw.w) / 2 : 0), box.h),
                              width: pct(swap ? draw.h : draw.w, box.w),
                              height: pct(swap ? draw.w : draw.h, box.h),
                              transform: it.turn ? `rotate(${it.turn}deg)` : undefined,
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <span className="num">Page {p + 1}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="card pdf-panel">
              <span className="big-ico">
                <FileImage size={28} />
              </span>
              <h2>Your pages show here</h2>
              <p>Add photos to see how they sit on A4, then make the PDF.</p>
            </div>
          )}
        </div>
      </div>
      {toast}
    </ToolFrame>
  );
}
