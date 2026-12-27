import Konva from 'konva';
import { memo, useEffect, useMemo, useState } from 'react';
import { Ellipse, Group, Image as KImage, Line, Path, Rect, Shape, Text as KText } from 'react-konva';

import { fontDef, PT_MM } from '@/lib/canvas/fonts';
import { ICON_BY_KEY, strokePath } from '@/lib/canvas/icons';
import { imageMatrix, isPlain } from '@/lib/canvas/image-matrix';
import { codeSvg } from '@/lib/canvas/html';
import type { Box } from '@/lib/canvas/geometry';
import { svgMarkup } from '@/lib/canvas/svg';
import type { CodeEl, DrawEl, El, ImageEl, Page, ShapeEl, SvgEl, TextEl } from '@/lib/canvas/types';

/* ---------- fonts ---------- */

let fontEpoch = 0;
const fontListeners = new Set<() => void>();
let fontsStarted = false;

/** Canvas text does not redraw when a web font arrives, so the editor bumps a counter that re-renders (and re-measures) it. */
export function useFontEpoch() {
  const [epoch, setEpoch] = useState(fontEpoch);
  useEffect(() => {
    const listener = () => setEpoch(fontEpoch);
    fontListeners.add(listener);
    if (!fontsStarted && typeof document !== 'undefined' && document.fonts) {
      fontsStarted = true;
      void Promise.all(['400 16px Switzer', '700 16px Switzer'].map((face) => document.fonts.load(face).catch(() => []))).then(() => {
        fontEpoch += 1;
        fontListeners.forEach((l) => l());
      });
    }
    return () => void fontListeners.delete(listener);
  }, []);
  return epoch;
}

function fontStyleOf(el: Pick<TextEl, 'bold' | 'italic'>) {
  return [el.italic ? 'italic' : '', el.bold ? 'bold' : ''].filter(Boolean).join(' ') || 'normal';
}

type TextLayout = Pick<TextEl, 'text' | 'font' | 'size' | 'bold' | 'italic' | 'lineHeight' | 'letterSpacing' | 'w' | 'align'>;

function textAttrs(el: TextLayout) {
  const sizeMm = el.size * PT_MM;
  return {
    text: el.text.length > 0 ? el.text : ' ',
    width: Math.max(1, el.w),
    fontFamily: fontDef(el.font).css,
    fontSize: sizeMm,
    fontStyle: fontStyleOf(el),
    lineHeight: el.lineHeight,
    letterSpacing: el.letterSpacing * sizeMm,
    align: el.align,
    wrap: 'word' as const,
  };
}

/** Height in mm the text needs at its current width (what the print HTML will take, give or take a hair). */
let measurer: Konva.Text | null = null;
const measured = new Map<string, number>();

export function measureTextHeightMm(el: TextLayout) {
  try {
    const attrs = textAttrs(el);
    const key = `${fontEpoch}|${attrs.fontFamily}|${attrs.fontSize}|${attrs.fontStyle}|${attrs.lineHeight}|${attrs.letterSpacing}|${attrs.width}|${attrs.align}|${attrs.text}`;
    const hit = measured.get(key);
    if (hit !== undefined) return hit;
    // One reused node: making a new Konva.Text per key press was a large part of typing lag.
    measurer ??= new Konva.Text(attrs);
    measurer.setAttrs(attrs);
    const h = measurer.height();
    if (measured.size > 600) measured.clear();
    measured.set(key, h);
    return h;
  } catch {
    return 0;
  }
}

/* ---------- images ---------- */

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string) {
  let found = imageCache.get(src);
  if (!found) {
    found = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('image failed'));
      img.src = src;
    });
    if (imageCache.size > 80) imageCache.clear();
    imageCache.set(src, found);
  }
  return found;
}

function useLoaded(src: string) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    let alive = true;
    setImg(null);
    loadImage(src).then(
      (loaded) => alive && setImg(loaded),
      () => undefined
    );
    return () => {
      alive = false;
    };
  }, [src]);
  return img;
}

/** Like useLoaded, but keeps showing the last picture until the new one is ready (no flicker while editing). */
function useLoadedKeep(src: string) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    let alive = true;
    loadImage(src).then(
      (loaded) => alive && setImg(loaded),
      () => undefined
    );
    return () => {
      alive = false;
    };
  }, [src]);
  return img;
}

const PREVIEW_SIDE = 1100;
const processed = new Map<string, HTMLCanvasElement>();

/** The photo with the same colour matrix the print uses (grey, black & white threshold, brightness, contrast). */
function processImage(img: HTMLImageElement, el: Pick<ImageEl, 'mode' | 'brightness' | 'contrast' | 'threshold'>) {
  const scale = Math.min(1, PREVIEW_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;
  ctx.drawImage(img, 0, 0, w, h);
  if (isPlain(el)) return canvas;
  const m = imageMatrix(el);
  const data = ctx.getImageData(0, 0, w, h);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255;
    const g = d[i + 1] / 255;
    const b = d[i + 2] / 255;
    const a = d[i + 3] / 255;
    d[i] = (m[0] * r + m[1] * g + m[2] * b + m[3] * a + m[4]) * 255;
    d[i + 1] = (m[5] * r + m[6] * g + m[7] * b + m[8] * a + m[9]) * 255;
    d[i + 2] = (m[10] * r + m[11] * g + m[12] * b + m[13] * a + m[14]) * 255;
    d[i + 3] = (m[15] * r + m[16] * g + m[17] * b + m[18] * a + m[19]) * 255;
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

function useProcessed(el: ImageEl) {
  const img = useLoaded(el.uri);
  const key = `${el.uri.length}:${el.uri.slice(-40)}|${el.mode}|${el.brightness}|${el.contrast}|${el.threshold}`;
  return useMemo(() => {
    if (!img) return null;
    let canvas = processed.get(key);
    if (!canvas) {
      canvas = processImage(img, el);
      if (processed.size > 40) processed.clear();
      processed.set(key, canvas);
    }
    return canvas;
    // `el` is read for its filter values, which are all in `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, key]);
}

/* ---------- element bodies (origin top-left, mm) ---------- */

function dashOf(el: Pick<ShapeEl, 'dash' | 'strokeW'>, k = 1) {
  return el.dash ? [Math.max(1, el.strokeW * 3) * k, Math.max(1, el.strokeW * 2) * k] : undefined;
}

function TextBody({ el }: { el: TextEl }) {
  const attrs = textAttrs(el);
  const off = el.size * 0.03 * PT_MM;
  return (
    <>
      {el.shadow ? <KText {...attrs} x={off} y={off} fill="#8A8A8A" /> : null}
      <KText {...attrs} fill={el.color} />
    </>
  );
}

function ShapeBody({ el }: { el: ShapeEl }) {
  const { w, h, strokeW: sw } = el;
  const fill = el.fill || undefined;
  const stroke = el.stroke && sw > 0 ? el.stroke : undefined;
  if (el.kind === 'rect' || el.kind === 'round') {
    const r = el.kind === 'round' ? Math.min(el.radius, w / 2, h / 2) : 0;
    return <Rect x={sw / 2} y={sw / 2} width={Math.max(0, w - sw)} height={Math.max(0, h - sw)} cornerRadius={r} fill={fill} stroke={stroke} strokeWidth={sw} dash={dashOf(el)} />;
  }
  if (el.kind === 'ellipse') {
    return (
      <Ellipse x={w / 2} y={h / 2} radiusX={Math.max(0, w / 2 - sw / 2)} radiusY={Math.max(0, h / 2 - sw / 2)} fill={fill} stroke={stroke} strokeWidth={sw} dash={dashOf(el)} />
    );
  }
  if (el.kind === 'line') {
    return <Line points={[0, h / 2, w, h / 2]} stroke={el.stroke || el.fill || '#000000'} strokeWidth={Math.max(0.1, sw)} dash={dashOf(el)} />;
  }
  const icon = ICON_BY_KEY[el.kind];
  if (!icon) return null;
  const k = 100 / Math.max(1, (w + h) / 2);
  return (
    <Path
      data={icon.d}
      scaleX={w / 100}
      scaleY={h / 100}
      fill={fill}
      fillRule={icon.evenOdd ? 'evenodd' : 'nonzero'}
      stroke={stroke}
      strokeWidth={sw * k}
      lineJoin="round"
      dash={dashOf(el, k)}
    />
  );
}

function ImageBody({ el }: { el: ImageEl }) {
  const canvas = useProcessed(el);
  if (!canvas) return <Rect width={el.w} height={el.h} fill="#D9DEDB" />;
  const iw = canvas.width;
  const ih = canvas.height;
  if (el.fit === 'cover') {
    const scale = Math.max(el.w / iw, el.h / ih);
    const cw = el.w / scale;
    const ch = el.h / scale;
    return <KImage image={canvas} width={el.w} height={el.h} crop={{ x: (iw - cw) / 2, y: (ih - ch) / 2, width: cw, height: ch }} />;
  }
  const scale = Math.min(el.w / iw, el.h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  return <KImage image={canvas} x={(el.w - dw) / 2} y={(el.h - dh) / 2} width={dw} height={dh} />;
}

function CodeBody({ el }: { el: CodeEl }) {
  const svg = useMemo(() => {
    try {
      // 12 px per mm: the browser rasterises the svg at its own size, so it must be large to stay sharp.
      return codeSvg(el, { scale: 12 });
    } catch {
      return '';
    }
  }, [el]);
  const img = useLoaded(svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : 'data:,');
  if (!svg) return <Rect width={el.w} height={el.h} stroke="#c93d26" strokeWidth={0.5} dash={[2, 1.5]} fill="rgba(201,61,38,0.06)" />;
  if (!img) return null;
  // The picture is exactly the element's box (the symbol fills it), so it is drawn edge to edge.
  return <KImage image={img} width={el.w} height={el.h} />;
}

function DrawBody({ el }: { el: DrawEl }) {
  const data = useMemo(() => el.strokes.map((s) => strokePath(s)).join(' '), [el.strokes]);
  return <Path data={data} stroke={el.color} strokeWidth={el.width} lineCap="round" lineJoin="round" />;
}

/** Pixels per mm the browser rasterises an SVG at: sharp when zoomed in, capped for big ones. */
function svgPxPerMm(el: SvgEl) {
  return Math.max(2, Math.min(12, 4000 / Math.max(el.w, el.h, 1)));
}

/** An imported SVG: the same markup the print page inlines, drawn as a picture of its box. */
function SvgBody({ el }: { el: SvgEl }) {
  const k = svgPxPerMm(el);
  const src = useMemo(() => {
    try {
      const markup = svgMarkup(el, { w: Math.round(el.w * k), h: Math.round(el.h * k) });
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
    } catch {
      return '';
    }
    // Moving or turning it does not change the picture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [el.id, el.markup, el.vb, el.w, el.h, el.lockAspect, el.flipX, el.flipY, el.recolor, el.fillAll, el.strokeAll, el.strokeMm, el.mono, el.invert, el.outline, el.crop, k]);
  const img = useLoadedKeep(src || 'data:,');
  if (!src) return <Rect width={el.w} height={el.h} stroke="#c93d26" strokeWidth={0.5} dash={[2, 1.5]} fill="rgba(201,61,38,0.06)" />;
  if (!img) return null;
  return <KImage image={img} width={el.w} height={el.h} />;
}

function Body({ el }: { el: El }) {
  if (el.type === 'text') return <TextBody el={el} />;
  if (el.type === 'shape') return <ShapeBody el={el} />;
  if (el.type === 'image') return <ImageBody el={el} />;
  if (el.type === 'code') return <CodeBody el={el} />;
  if (el.type === 'svg') return <SvgBody el={el} />;
  if (el.type === 'draw') return <DrawBody el={el} />;
  return null;
}

/**
 * One element: its box's centre, turned, with the origin at its top-left. While a gesture runs,
 * `live` stretches the laid-out element into the new box (the real change is committed on release).
 */
export const ElementNode = memo(function ElementNode({ el, live, epoch }: { el: El; live?: Box | null; epoch: number }) {
  const b = live ?? el;
  const sx = el.w > 0 ? b.w / el.w : 1;
  const sy = el.h > 0 ? b.h / el.h : 1;
  // `epoch` as the key makes text lay itself out again once its web font has loaded.
  return (
    <Group key={epoch} x={b.x + b.w / 2} y={b.y + b.h / 2} offsetX={el.w / 2} offsetY={el.h / 2} scaleX={sx} scaleY={sy} rotation={b.rot} opacity={el.opacity}>
      <Body el={el} />
    </Group>
  );
});

/* ---------- page paper ---------- */

/** Page colour and the optional dot / grid / ruled / check pattern. */
export function PageSurface({ page, w, h }: { page: Page; w: number; h: number }) {
  return (
    <>
      <Rect width={w} height={h} fill={page.bg} />
      {page.pattern !== 'none' ? (
        <Shape
          listening={false}
          sceneFunc={(context) => {
            const c = (context as unknown as { _context: CanvasRenderingContext2D })._context;
            const g = Math.max(1.5, page.patternGap);
            c.save();
            c.beginPath();
            if (page.pattern === 'dots') {
              const r = Math.max(0.2, g * 0.05);
              for (let y = g / 2; y < h; y += g) {
                for (let x = g / 2; x < w; x += g) {
                  c.moveTo(x + r, y);
                  c.arc(x, y, r, 0, Math.PI * 2);
                }
              }
              c.fillStyle = page.patternColor;
              c.fill();
            } else if (page.pattern === 'checks') {
              const half = g / 2;
              for (let r = 0; r * half < h; r += 1) {
                for (let col = 0; col * half < w; col += 1) {
                  if ((r + col) % 2 === 0) c.rect(col * half, r * half, half, half);
                }
              }
              c.fillStyle = page.patternColor;
              c.fill();
            } else {
              if (page.pattern === 'grid') {
                for (let x = g; x < w; x += g) {
                  c.moveTo(x, 0);
                  c.lineTo(x, h);
                }
              }
              for (let y = g; y < h; y += g) {
                c.moveTo(0, y);
                c.lineTo(w, y);
              }
              c.lineWidth = 0.15;
              c.strokeStyle = page.patternColor;
              c.stroke();
            }
            c.restore();
          }}
          // A stable identity for Konva's own caching of the draw function.
          key={`${page.pattern}-${page.patternGap}-${page.patternColor}-${w}-${h}`}
        />
      ) : null}
    </>
  );
}
