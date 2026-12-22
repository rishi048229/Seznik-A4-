import {
  ColorMatrix,
  DashPathEffect,
  Group,
  Image,
  ImageSVG,
  Line,
  Oval,
  Paragraph,
  Path,
  Rect,
  RoundedRect,
  Skia,
  useImage,
  vec,
  type SkPath,
  type SkSVG,
  type SkTypefaceFontProvider,
} from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';

import { codeSvg } from '@/lib/canvas/html';
import { ICON_BY_KEY, strokePath } from '@/lib/canvas/icons';
import { imageMatrix, isPlain } from '@/lib/canvas/image-matrix';
import { svgMarkup } from '@/lib/canvas/svg';
import type { CodeEl, DrawEl, El, ImageEl, Page, ShapeEl, SvgEl, TextEl } from '@/lib/canvas/types';

import { buildParagraph, U } from './text-layout';

const pathCache = new Map<string, SkPath | null>();
function svgPath(d: string): SkPath | null {
  let path = pathCache.get(d);
  if (path === undefined) {
    path = Skia.Path.MakeFromSVGString(d);
    if (pathCache.size > 400) pathCache.clear();
    pathCache.set(d, path);
  }
  return path;
}

const svgCache = new Map<string, SkSVG | null>();
function svgDoc(markup: string): SkSVG | null {
  let doc = svgCache.get(markup);
  if (doc === undefined) {
    doc = Skia.SVG.MakeFromString(markup);
    if (svgCache.size > 60) svgCache.clear();
    svgCache.set(markup, doc);
  }
  return doc;
}

function TextNode({ el, provider }: { el: TextEl; provider: SkTypefaceFontProvider | null }) {
  const paragraph = useMemo(
    () => buildParagraph(el, provider),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [el.text, el.font, el.size, el.bold, el.italic, el.color, el.align, el.lineHeight, el.letterSpacing, el.w, provider]
  );
  const shadow = useMemo(
    () => (el.shadow ? buildParagraph(el, provider, '#8A8A8A') : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [el.shadow, el.text, el.font, el.size, el.bold, el.italic, el.align, el.lineHeight, el.letterSpacing, el.w, provider]
  );
  const off = el.size * 0.03 * 0.3528 * U;
  return (
    <Group transform={[{ scale: 1 / U }]}>
      {shadow ? (
        <Group transform={[{ translateX: off }, { translateY: off }]}>
          <Paragraph paragraph={shadow} x={0} y={0} width={Math.max(1, el.w * U)} />
        </Group>
      ) : null}
      <Paragraph paragraph={paragraph} x={0} y={0} width={Math.max(1, el.w * U)} />
    </Group>
  );
}

function dashFor(el: ShapeEl, k = 1) {
  return el.dash ? <DashPathEffect intervals={[Math.max(1, el.strokeW * 3) * k, Math.max(1, el.strokeW * 2) * k]} /> : null;
}

function ShapeNode({ el }: { el: ShapeEl }) {
  const { w, h, strokeW: sw } = el;
  if (el.kind === 'rect' || el.kind === 'round') {
    const r = el.kind === 'round' ? Math.min(el.radius, w / 2, h / 2) : 0;
    return (
      <>
        {el.fill ? <RoundedRect x={0} y={0} width={w} height={h} r={r} color={el.fill} /> : null}
        {el.stroke && sw > 0 ? (
          <RoundedRect x={sw / 2} y={sw / 2} width={Math.max(0, w - sw)} height={Math.max(0, h - sw)} r={Math.max(0, r - sw / 2)} color={el.stroke} style="stroke" strokeWidth={sw}>
            {dashFor(el)}
          </RoundedRect>
        ) : null}
      </>
    );
  }
  if (el.kind === 'ellipse') {
    return (
      <>
        {el.fill ? <Oval x={0} y={0} width={w} height={h} color={el.fill} /> : null}
        {el.stroke && sw > 0 ? (
          <Oval x={sw / 2} y={sw / 2} width={Math.max(0, w - sw)} height={Math.max(0, h - sw)} color={el.stroke} style="stroke" strokeWidth={sw}>
            {dashFor(el)}
          </Oval>
        ) : null}
      </>
    );
  }
  if (el.kind === 'line') {
    return (
      <Line p1={vec(0, h / 2)} p2={vec(w, h / 2)} color={el.stroke || el.fill || '#000000'} style="stroke" strokeWidth={Math.max(0.1, sw)}>
        {dashFor(el)}
      </Line>
    );
  }
  const icon = ICON_BY_KEY[el.kind];
  const path = icon ? svgPath(icon.d) : null;
  if (!icon || !path) return null;
  const k = 100 / Math.max(1, (w + h) / 2);
  return (
    <Group transform={[{ scaleX: w / 100 }, { scaleY: h / 100 }]}>
      {el.fill ? <Path path={path} color={el.fill} fillType={icon.evenOdd ? 'evenOdd' : 'winding'} /> : null}
      {el.stroke && sw > 0 ? (
        <Path path={path} color={el.stroke} style="stroke" strokeWidth={sw * k} strokeJoin="round">
          {dashFor(el, k)}
        </Path>
      ) : null}
    </Group>
  );
}

function ImageNode({ el }: { el: ImageEl }) {
  const image = useImage(el.uri);
  const plain = isPlain(el);
  const matrix = useMemo(() => imageMatrix(el), [el]);
  if (!image) return <Rect x={0} y={0} width={el.w} height={el.h} color="#D9DEDB" />;
  return (
    <Image image={image} x={0} y={0} width={el.w} height={el.h} fit={el.fit}>
      {plain ? null : <ColorMatrix matrix={matrix} />}
    </Image>
  );
}

function CodeNode({ el }: { el: CodeEl }) {
  const svg = useMemo(() => svgDoc(codeSvg(el)), [el]);
  // A code that cannot be drawn (bad number, too long) shows as a red box instead of vanishing.
  if (!svg) return <Rect x={0} y={0} width={el.w} height={el.h} color="rgba(201,61,38,0.14)" />;
  return <ImageSVG svg={svg} x={0} y={0} width={el.w} height={el.h} />;
}

function DrawNode({ el }: { el: DrawEl }) {
  const path = useMemo(() => svgPath(el.strokes.map((s) => strokePath(s)).join(' ')), [el.strokes]);
  if (!path) return null;
  return <Path path={path} color={el.color} style="stroke" strokeWidth={el.width} strokeCap="round" strokeJoin="round" />;
}

/** An imported SVG: the same markup the print page inlines, so screen and paper match. */
function SvgNode({ el }: { el: SvgEl }) {
  const svg = useMemo(
    () => svgDoc(svgMarkup(el)),
    // Position and rotation do not change the drawing, so moving it does not re-parse.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [el.id, el.markup, el.vb, el.w, el.h, el.lockAspect, el.flipX, el.flipY, el.recolor, el.fillAll, el.strokeAll, el.strokeMm, el.mono, el.invert, el.outline, el.crop]
  );
  if (!svg) return <Rect x={0} y={0} width={el.w} height={el.h} color="rgba(201,61,38,0.14)" />;
  return <ImageSVG svg={svg} x={0} y={0} width={el.w} height={el.h} />;
}

/** What an element looks like inside its own box (origin top-left, mm). */
function BodyImpl({ el, provider }: { el: El; provider: SkTypefaceFontProvider | null }) {
  if (el.type === 'text') return <TextNode el={el} provider={provider} />;
  if (el.type === 'shape') return <ShapeNode el={el} />;
  if (el.type === 'image') return <ImageNode el={el} />;
  if (el.type === 'code') return <CodeNode el={el} />;
  if (el.type === 'svg') return <SvgNode el={el} />;
  if (el.type === 'draw') return <DrawNode el={el} />;
  return null;
}
export const ElementBody = memo(BodyImpl);

const PATTERN_COLOR = (page: Page) => page.patternColor;

/** Page paper: colour and the optional dot / grid / ruled / check pattern. */
export function PageSurface({ page, w, h }: { page: Page; w: number; h: number }) {
  const path = useMemo(() => {
    if (page.pattern === 'none') return null;
    const g = Math.max(1.5, page.patternGap);
    const p = Skia.PathBuilder.Make();
    if (page.pattern === 'dots') {
      for (let y = g / 2; y < h; y += g) for (let x = g / 2; x < w; x += g) p.addCircle(x, y, Math.max(0.2, g * 0.05));
    } else if (page.pattern === 'grid') {
      for (let x = g; x < w; x += g) {
        p.moveTo(x, 0);
        p.lineTo(x, h);
      }
      for (let y = g; y < h; y += g) {
        p.moveTo(0, y);
        p.lineTo(w, y);
      }
    } else if (page.pattern === 'lines') {
      for (let y = g; y < h; y += g) {
        p.moveTo(0, y);
        p.lineTo(w, y);
      }
    } else {
      for (let r = 0; r * (g / 2) < h; r += 1) {
        for (let c = 0; c * (g / 2) < w; c += 1) {
          if ((r + c) % 2 === 0) p.addRect(Skia.XYWHRect(c * (g / 2), r * (g / 2), g / 2, g / 2));
        }
      }
    }
    return p.detach();
  }, [page.pattern, page.patternGap, w, h]);
  const filled = page.pattern === 'dots' || page.pattern === 'checks';
  return (
    <>
      <Rect x={0} y={0} width={w} height={h} color={page.bg} />
      {path ? (
        <Path path={path} color={PATTERN_COLOR(page)} style={filled ? 'fill' : 'stroke'} strokeWidth={0.15} />
      ) : null}
    </>
  );
}
