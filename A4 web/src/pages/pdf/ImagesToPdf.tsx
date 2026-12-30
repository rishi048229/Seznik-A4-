import { JpgToPdf, Camera, Crop, FileImage, GripVertical, ImagePlus, RotateCw } from '~/components/icons/glyph';
import { useEffect, useMemo, useRef, useState } from 'react';

import { imageLayout, imagesToPdf, type ImagesToPdfOptions } from '@/lib/convert/pdf-tools';
import { friendlyError } from '@/lib/convert/sniff';
import { Segmented, Toggle } from '~/components/ui';
import { fitImage, prepareImage, type PreparedImage } from '~/lib/pdf/images';
import { sizeLabel } from '~/lib/pdf/render';
import { cropPage, findPage, inset, type Corners } from '~/lib/pdf/scan-page';
import { useToolUsage } from '~/lib/tools-usage';

import { CropDialog } from './CropDialog';
import { dropClass, dropLine, moved, MoveButtons, type Drag } from './PageTools';
import { DropArea, FileChip, Honest, PdfResult, Progress, ToolFrame, useCharge, useToastLine, type ResultFile } from './parts';
import { StoryBox } from '~/components/icons/story/StoryIcon';

const MAX_IMAGES = 100;

/** `source` is the photo as picked; the item itself is the cropped page once `corners` is set. */
type Item = PreparedImage & { key: string; turn: number; source: PreparedImage; corners: Corners | null };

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

/**
 * "Document look" for camera photos of paper: grey, the paper evened out to white and the ink darkened, like a
 * scanner (and like the thermal printer will print it). Auto-levels from the 2nd and 70th percentile of brightness.
 */
async function scanLook(img: PreparedImage): Promise<PreparedImage> {
  const bitmap = await createImageBitmap(new Blob([img.bytes as BlobPart]));
  const k = Math.min(1, 3000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  // See-through parts of a PNG are paper, not black.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < px.length; i += 4) hist[(px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8] += 1;
  const total = px.length / 4;
  const at = (q: number) => {
    let sum = 0;
    for (let v = 0; v < 256; v += 1) if ((sum += hist[v]) >= total * q) return v;
    return 255;
  };
  // Paper goes to white, never to black: a page with little ink has paper even at the 2nd percentile.
  const hi = Math.max(90, at(0.7));
  const lo = Math.min(at(0.02), hi - 90);
  const lut = new Uint8Array(256);
  for (let v = 0; v < 256; v += 1) {
    const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
    lut[v] = Math.round(255 * t ** 1.4);
  }
  for (let i = 0; i < px.length; i += 4) {
    const g = lut[(px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8];
    px[i] = px[i + 1] = px[i + 2] = g;
  }
  ctx.putImageData(data, 0, 0);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.88));
  const out = { ...img, format: 'jpg' as const, bytes: new Uint8Array(await blob!.arrayBuffer()), width: canvas.width, height: canvas.height };
  canvas.width = canvas.height = 0;
  return out;
}

type Layout = ReturnType<typeof imageLayout>;

/**
 * Makes the PDF one picture at a time (a 100-photo album never holds every full-size copy at once). Unless
 * "Keep original quality" is on, each picture is scaled to 300 dpi of the box it fills on paper: a 12 MP phone
 * photo in a quarter-page box needs about 1,800 px, not 4,000.
 */
async function buildImagesPdf(items: Item[], layout: Layout, options: ImagesToPdfOptions, look: boolean, original: boolean, onStep: (done: number) => void) {
  const boxPt = new Map<number, number>();
  for (const page of layout) for (const { image, box } of page.boxes) boxPt.set(image, Math.max(box.w, box.h));
  const prepared: PreparedImage[] = [];
  for (const [i, item] of items.entries()) {
    let img = await turned(item, item.turn);
    if (look) img = await scanLook(img);
    if (!original) img = await fitImage(img, Math.max(600, Math.round(((boxPt.get(i) ?? 842) / 72) * 300)));
    prepared.push(img);
    onStep(i + 1);
  }
  return imagesToPdf(prepared, options);
}

/** /pdf/images: photos and scans on A4 pages. /pdf/scan: the same, from the camera, with a document look. */
export function ImagesToPdf({ scan = false }: { scan?: boolean }) {
  const tool = useToolUsage();
  const [toast, say] = useToastLine();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState<{ done: number; total: number } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [perPage, setPerPage] = useState<1 | 2 | 4 | 6 | 9>(1);
  const [fit, setFit] = useState<'fit' | 'fill'>('fit');
  const [marginMm, setMargin] = useState(10);
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [look, setLook] = useState(scan);
  const [result, setResult] = useState<ResultFile | null>(null);
  const [making, setMaking] = useState<{ done: number; total: number } | null>(null);
  const [original, setOriginal] = useState(false);
  const [cropping, setCropping] = useState<Item | null>(null);
  const urls = useRef(new Set<string>());
  const [drag, setDrag] = useState<Drag>(null);
  const charge = useCharge(tool, 'convert', String(result?.bytes.length ?? 0) + (result?.name ?? ''), say);

  useEffect(() => {
    const held = urls.current;
    return () => held.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  async function add(files: File[]) {
    const pictures = files.slice(0, Math.max(0, MAX_IMAGES - items.length));
    const errs: string[] = [];
    if (files.length > pictures.length) errs.push(`Up to ${MAX_IMAGES} images at a time.`);
    setLoading({ done: 0, total: pictures.length });
    const ready: Item[] = [];
    const stamp = Date.now();
    for (const [i, file] of pictures.entries()) {
      const img = await prepareImage(file).catch((e: unknown) => {
        errs.push(friendlyError(e, `${file.name} could not be read as a picture.`, file.name));
        return null;
      });
      if (img) {
        urls.current.add(img.url);
        // Camera scans: cut the page out of its surroundings when its edges are clear.
        const found = scan ? await findPage(img).catch(() => null) : null;
        const corners = found && inset(found);
        const page = corners ? await cropPage(img, corners).catch(() => null) : null;
        if (page) urls.current.add(page.url);
        ready.push({ ...(page ?? img), key: `${stamp}-${i}-${file.name}`, turn: 0, source: img, corners: page ? corners : null });
      }
      setLoading({ done: i + 1, total: pictures.length });
    }
    setLoading(null);
    setErrors(errs);
    setResult(null);
    setItems((cur) => [...cur, ...ready]);
  }

  async function crop(item: Item, corners: Corners | null) {
    setCropping(null);
    const page = corners
      ? await cropPage(item.source, corners).catch((e: unknown) => {
          say(friendlyError(e, 'Could not cut out the page. The photo is unchanged.'), 'error');
          return null;
        })
      : item.source;
    if (!page) return;
    if (item.url !== item.source.url) forget(item.url);
    urls.current.add(page.url);
    setItems((cur) => cur.map((x) => (x.key === item.key ? { ...x, ...page, corners } : x)));
    setResult(null);
  }

  function forget(url: string) {
    URL.revokeObjectURL(url);
    urls.current.delete(url);
  }

  const title = items[0]?.name.replace(/\.[^.]+$/, '');
  const options: ImagesToPdfOptions = useMemo(() => ({ perPage, fit, marginMm, orientation, title }), [perPage, fit, marginMm, orientation, title]);
  const shown = useMemo(() => items.map((i) => (i.turn % 180 ? { width: i.height, height: i.width } : { width: i.width, height: i.height })), [items]);
  const layout = useMemo(() => (shown.length ? imageLayout(shown, options) : []), [shown, options]);

  async function make() {
    if (making) return;
    setMaking({ done: 0, total: items.length });
    const bytes = await buildImagesPdf(items, layout, options, look, original, (done) => setMaking({ done, total: items.length })).catch((e: unknown) => {
      say(friendlyError(e, 'Could not make the PDF. Try fewer or smaller pictures.'), 'error');
      return null;
    });
    setMaking(null);
    if (!bytes) return;
    const base = scan ? `Scan ${new Date().toISOString().slice(0, 10)}` : items.length === 1 ? items[0].name.replace(/\.[^.]+$/, '') : `${items.length} images`;
    setResult({ bytes, name: `${base}.pdf`, pageCount: layout.length });
  }

  function move(from: number, to: number) {
    setItems((cur) => moved(cur, from, to));
    setResult(null);
  }

  return (
    <ToolFrame title={scan ? 'Scan to PDF' : 'Images to PDF'} caption={scan ? 'Photograph pages with your phone camera and get a clean, printable A4 PDF.' : 'Photos, scans and screenshots on A4 pages: one per page or a neat grid.'} kind="convert" tool={tool}>
      <div className="pdf-work">
        <div className="pdf-side">
          {scan ? (
            <DropArea accept="image/*" capture="environment" onFiles={(f) => void add(f)} title={items.length ? 'Scan the next page' : 'Take a photo of the page'} hint="On a phone this opens the camera; on a computer pick photos" types={['CAMERA', 'JPG', 'PNG']} icon={<Camera size={28} />} compact={items.length > 0} />
          ) : null}
          <DropArea accept="image/*,.heic,.heif" multiple onFiles={(f) => void add(f)} title={scan ? 'Or choose photos' : items.length ? 'Add more images' : 'Drop photos here'} hint="JPG, PNG, WebP, GIF, BMP; HEIC where your browser opens it" types={['JPG', 'PNG', 'WEBP', 'HEIC']} icon={<ImagePlus size={28} />} compact={scan || items.length > 0} />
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
                  className={`pdf-file${drag?.from === index ? ' dragging' : ''}${dropClass(drag, index)}`}
                  style={dropLine(drag, index)}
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
                    <>
                      <MoveButtons name={item.name} index={index} count={items.length} move={move} />
                      <button type="button" className={`icon-btn${item.corners ? ' on' : ''}`} aria-label={`Crop ${item.name}`} title={item.corners ? 'Cropped to the page. Change it' : 'Crop to the page'} onClick={() => setCropping(item)}>
                        <Crop size={16} />
                      </button>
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
                    </>
                  }
                  onRemove={() => {
                    forget(item.url);
                    forget(item.source.url);
                    setItems((cur) => cur.filter((x) => x.key !== item.key));
                    setResult(null);
                  }}
                />
              ))}
              <span className="caption">Drag, or use the arrows, to change the order.</span>
            </div>
          ) : null}

          {items.length ? (
            <div className="card pdf-card">
              <h3>Layout</h3>
              <Segmented label="Images per page" value={perPage} options={[1, 2, 4, 6, 9] as const} onChange={(v) => (setPerPage(v), setResult(null))} />
              <Segmented label="Size in the box" value={fit} options={[{ value: 'fit' as const, label: 'Whole image' }, { value: 'fill' as const, label: 'Fill the box' }]} onChange={(v) => (setFit(v), setResult(null))} />
              <Segmented label="Margins" value={marginMm} options={[{ value: 0, label: 'None' }, { value: 5, label: 'Small' }, { value: 10, label: 'Normal' }, { value: 20, label: 'Wide' }]} onChange={(v) => (setMargin(v), setResult(null))} />
              <Toggle label="Document look (clean white paper, dark text)" checked={look} onChange={(v) => (setLook(v), setResult(null))} />
              <Segmented label="Page" value={orientation} options={[{ value: 'auto' as const, label: 'Auto' }, { value: 'portrait' as const, label: 'Upright' }, { value: 'landscape' as const, label: 'Sideways' }]} onChange={(v) => (setOrientation(v), setResult(null))} />
              <Toggle label="Keep original quality (bigger file)" checked={original} onChange={(v) => (setOriginal(v), setResult(null))} />
              <button type="button" className="btn btn-primary pdf-convert-btn" disabled={!!making || !!loading} onClick={() => void make()}>
                <FileImage size={19} /> {making ? 'Making your PDF…' : `Make PDF · ${layout.length} ${layout.length === 1 ? 'page' : 'pages'}`}
              </button>
              {making && making.total > 1 ? <Progress label="Placing pictures…" done={making.done} total={making.total} /> : null}
            </div>
          ) : (
            <Honest>{scan ? 'Hold the phone flat above the page in good light. Photos stay in this browser.' : 'Phone photos are turned upright automatically. Pictures stay in this browser.'}</Honest>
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
                              filter: look ? 'grayscale(1) contrast(1.6) brightness(1.1)' : undefined,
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
              <StoryBox className="big-ico">
                <JpgToPdf size={28} />
              </StoryBox>
              <h2>Your pages show here</h2>
              <p>Add photos to see how they sit on A4, then make the PDF.</p>
            </div>
          )}
        </div>
      </div>
      {cropping ? <CropDialog image={cropping.source} corners={cropping.corners} onClose={() => setCropping(null)} onApply={(c) => void crop(cropping, c)} /> : null}
      {toast}
    </ToolFrame>
  );
}
