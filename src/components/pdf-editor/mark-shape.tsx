import { FontSlant, FontWeight, Skia } from '@shopify/react-native-skia';
import { Ellipse, G, Image as SvgImage, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { inkPath, type Annotation, type FontFamily } from '@/lib/convert/pdf-edit';
import { isPlain, layoutText, noteBox, symbolPath } from '@/lib/convert/pdf-marks';

const FONTS: Record<FontFamily, string> = { sans: 'sans-serif', serif: 'serif', mono: 'monospace' };
const measured = new Map<string, number>();

/** How wide the phone's own font draws this line at size 100, so it can be fitted to the width that prints. */
function phoneWidth(text: string, font: FontFamily, bold?: boolean, italic?: boolean) {
  const key = `${font}${bold ? 'b' : ''}${italic ? 'i' : ''}:${text}`;
  const known = measured.get(key);
  if (known !== undefined) return known;
  const builder = Skia.ParagraphBuilder.Make({ maxLines: 1 });
  builder.pushStyle({
    fontFamilies: [FONTS[font]],
    fontSize: 100,
    fontStyle: { weight: bold ? FontWeight.Bold : FontWeight.Normal, slant: italic ? FontSlant.Italic : FontSlant.Upright },
  });
  builder.addText(text);
  const paragraph = builder.build();
  paragraph.layout(1_000_000);
  const width = paragraph.getLongestLine();
  if (measured.size > 600) measured.clear();
  measured.set(key, width);
  return width;
}

/** Sideways stretch that makes a line on screen as wide as it prints. */
function fit(text: string, width: number, sizePt: number, font: FontFamily, bold?: boolean, italic?: boolean) {
  if (!text.trim() || !isPlain(text)) return 1;
  const own = (phoneWidth(text, font, bold, italic) * sizePt) / 100;
  return own > 0 ? Math.max(0.6, Math.min(1.6, width / own)) : 1;
}

/** One item on the page, drawn the way it is saved (src/lib/convert/pdf-edit.ts). Coordinates are points. */
export function MarkShape({ mark: a }: { mark: Annotation }) {
  switch (a.type) {
    case 'text': {
      const note = a.bg ? noteBox(a) : null;
      const thick = Math.max(0.6, a.sizePt * 0.06);
      return (
        <G opacity={a.opacity ?? 1}>
          {note ? <Rect x={note.x} y={note.y} width={note.w} height={note.h} fill={a.bg ?? undefined} /> : null}
          {layoutText(a).lines.map((l, i) => (
            <G key={i}>
              <G transform={`translate(${l.x} ${l.baseline}) scale(${fit(l.text, l.w, a.sizePt, a.font, a.bold, a.italic)} 1)`}>
                <SvgText x={0} y={0} fontSize={a.sizePt} fill={a.color} fontFamily={FONTS[a.font]} fontWeight={a.bold ? 'bold' : 'normal'} fontStyle={a.italic ? 'italic' : 'normal'}>
                  {l.text}
                </SvgText>
              </G>
              {a.underline && l.text ? <Line x1={l.x} x2={l.x + l.w} y1={l.baseline + a.sizePt * 0.13} y2={l.baseline + a.sizePt * 0.13} stroke={a.color} strokeWidth={thick} /> : null}
              {a.strike && l.text ? <Line x1={l.x} x2={l.x + l.w} y1={l.baseline - a.sizePt * 0.27} y2={l.baseline - a.sizePt * 0.27} stroke={a.color} strokeWidth={thick} /> : null}
            </G>
          ))}
        </G>
      );
    }
    case 'underline':
    case 'strikeout': {
      const y = a.y + a.h * (a.type === 'underline' ? 0.98 : 0.56);
      return <Line x1={a.x} x2={a.x + a.w} y1={y} y2={y} stroke={a.color} strokeWidth={Math.max(0.8, a.h * 0.07)} strokeLinecap="round" />;
    }
    case 'symbol':
      return a.kind === 'dot' ? (
        <Ellipse cx={a.x + a.w / 2} cy={a.y + a.h / 2} rx={a.w * 0.36} ry={a.h * 0.36} fill={a.color} />
      ) : (
        <Path d={symbolPath(a.kind, a).map((q) => `M${q.map((c) => c.join(' ')).join('L')}`).join('')} fill="none" stroke={a.color} strokeWidth={Math.max(1, a.w * 0.13)} strokeLinecap="round" strokeLinejoin="round" />
      );
    case 'highlight':
      return <Rect x={a.x} y={a.y} width={a.w} height={a.h} fill={a.color} opacity={0.45} />;
    case 'whiteout':
      return <Rect x={a.x} y={a.y} width={a.w} height={a.h} fill="#ffffff" stroke="#94a3b8" strokeWidth={0.6} strokeDasharray="3 2" />;
    case 'redact':
      return <Rect x={a.x} y={a.y} width={a.w} height={a.h} fill="#000000" />;
    case 'rect':
      return <Rect x={a.x} y={a.y} width={a.w} height={a.h} fill={a.fill ?? 'none'} stroke={a.stroke} strokeWidth={a.width} />;
    case 'ellipse':
      return <Ellipse cx={a.x + a.w / 2} cy={a.y + a.h / 2} rx={a.w / 2} ry={a.h / 2} fill={a.fill ?? 'none'} stroke={a.stroke} strokeWidth={a.width} />;
    case 'line':
    case 'arrow': {
      const angle = Math.atan2(a.y2 - a.y1, a.x2 - a.x1);
      const len = Math.max(8, a.width * 4);
      const head = [-1, 1].map((s) => `M${a.x2} ${a.y2} L${a.x2 - len * Math.cos(angle + (s * Math.PI) / 7)} ${a.y2 - len * Math.sin(angle + (s * Math.PI) / 7)}`).join(' ');
      return (
        <G stroke={a.color} strokeWidth={a.width} strokeLinecap="round" fill="none">
          <Line x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} />
          {a.type === 'arrow' ? <Path d={head} /> : null}
        </G>
      );
    }
    case 'ink':
      return <Path d={inkPath(a.strokes)} stroke={a.color} strokeWidth={a.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
    case 'image':
      return <SvgImage x={a.x} y={a.y} width={a.w} height={a.h} href={a.src} opacity={a.opacity ?? 1} preserveAspectRatio="none" />;
    case 'stamp': {
      const border = Math.max(1.5, Math.min(a.w, a.h) * 0.06);
      const words = a.text.toUpperCase();
      const at100 = phoneWidth(words, 'sans', true);
      const size = Math.min(a.h * 0.5, at100 > 0 ? ((a.w - border * 4) * 100) / at100 : a.h * 0.5);
      return (
        <G opacity={0.9 * (a.opacity ?? 1)}>
          <Rect x={a.x} y={a.y} width={a.w} height={a.h} fill="none" stroke={a.color} strokeWidth={border} />
          <SvgText x={a.x + a.w / 2} y={a.y + a.h / 2 + size * 0.35} fill={a.color} fontSize={size} fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">
            {words}
          </SvgText>
        </G>
      );
    }
  }
}
