/**
 * Vector shapes and stickers, all drawn in a 100 × 100 box and stretched to the element.
 * Skia (editor) and SVG (print) read the same path strings, so what you design is what prints.
 */
export type IconDef = { key: string; label: string; d: string; evenOdd?: boolean; group: 'shape' | 'sticker' };

const f = (n: number) => Math.round(n * 100) / 100;

/** A regular polygon or star centred in the box. */
function star(points: number, inner: number, rotate = -90, outer = 48) {
  const out: string[] = [];
  const steps = inner > 0 ? points * 2 : points;
  for (let i = 0; i < steps; i += 1) {
    const radius = inner > 0 && i % 2 === 1 ? outer * inner : outer;
    const angle = ((rotate + (360 / steps) * i) * Math.PI) / 180;
    out.push(`${i === 0 ? 'M' : 'L'}${f(50 + radius * Math.cos(angle))} ${f(50 + radius * Math.sin(angle))}`);
  }
  return `${out.join(' ')} Z`;
}

function circle(cx: number, cy: number, r: number) {
  return `M${f(cx - r)} ${f(cy)} A${r} ${r} 0 1 0 ${f(cx + r)} ${f(cy)} A${r} ${r} 0 1 0 ${f(cx - r)} ${f(cy)} Z`;
}

function petals(count: number, ring: number, size: number) {
  const parts: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = ((360 / count) * i - 90) * (Math.PI / 180);
    parts.push(circle(f(50 + ring * Math.cos(angle)), f(50 + ring * Math.sin(angle)), size));
  }
  return parts.join(' ');
}

function rays(count: number) {
  const parts: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const a = ((360 / count) * i - 90) * (Math.PI / 180);
    const left = a - 0.13;
    const right = a + 0.13;
    parts.push(
      `M${f(50 + 33 * Math.cos(left))} ${f(50 + 33 * Math.sin(left))} L${f(50 + 48 * Math.cos(a))} ${f(50 + 48 * Math.sin(a))} L${f(50 + 33 * Math.cos(right))} ${f(50 + 33 * Math.sin(right))} Z`
    );
  }
  return parts.join(' ');
}

export const ICONS: IconDef[] = [
  { key: 'triangle', label: 'Triangle', group: 'shape', d: 'M50 6 L96 92 H4 Z' },
  { key: 'diamond', label: 'Diamond', group: 'shape', d: 'M50 2 L98 50 L50 98 L2 50 Z' },
  { key: 'pentagon', label: 'Pentagon', group: 'shape', d: star(5, 0) },
  { key: 'hexagon', label: 'Hexagon', group: 'shape', d: star(6, 0, 0) },
  { key: 'octagon', label: 'Octagon', group: 'shape', d: star(8, 0, -22.5) },
  { key: 'star', label: 'Star', group: 'shape', d: star(5, 0.42) },
  { key: 'star6', label: 'Star 6', group: 'shape', d: star(6, 0.55) },
  { key: 'burst', label: 'Burst', group: 'shape', d: star(14, 0.78) },
  { key: 'seal', label: 'Seal', group: 'shape', d: star(20, 0.9) },
  { key: 'arrow', label: 'Arrow', group: 'shape', d: 'M2 36 H58 V10 L98 50 L58 90 V64 H2 Z' },
  { key: 'chevron', label: 'Chevron', group: 'shape', d: 'M2 10 H54 L98 50 L54 90 H2 L46 50 Z' },
  { key: 'bubble', label: 'Speech', group: 'shape', d: 'M6 8 H94 V68 H50 L24 94 V68 H6 Z' },
  { key: 'ribbon', label: 'Ribbon', group: 'shape', d: 'M2 18 H98 L84 50 L98 82 H2 L16 50 Z' },
  { key: 'plus', label: 'Plus', group: 'shape', d: 'M36 4 H64 V36 H96 V64 H64 V96 H36 V64 H4 V36 H36 Z' },
  { key: 'cross', label: 'Cross', group: 'shape', d: 'M18 6 L50 38 L82 6 L94 18 L62 50 L94 82 L82 94 L50 62 L18 94 L6 82 L38 50 L6 18 Z' },
  { key: 'heart', label: 'Heart', group: 'sticker', d: 'M50 92 C8 60 0 36 14 20 C28 6 46 12 50 28 C54 12 72 6 86 20 C100 36 92 60 50 92 Z' },
  { key: 'bolt', label: 'Bolt', group: 'sticker', d: 'M60 2 L18 56 H44 L36 98 L84 40 H56 Z' },
  { key: 'check', label: 'Tick', group: 'sticker', d: 'M6 54 L20 40 L40 60 L80 14 L94 28 L40 88 Z' },
  { key: 'moon', label: 'Moon', group: 'sticker', d: 'M62 4 C30 6 8 30 8 58 C8 82 28 98 52 98 C70 98 86 88 94 72 C66 76 40 60 40 36 C40 24 48 12 62 4 Z' },
  { key: 'sun', label: 'Sun', group: 'sticker', d: `${circle(50, 50, 22)} ${rays(10)}` },
  { key: 'cloud', label: 'Cloud', group: 'sticker', d: 'M24 82 C4 82 -2 58 16 50 C12 30 36 20 48 34 C56 16 86 20 88 44 C102 46 106 78 86 82 Z' },
  { key: 'drop', label: 'Drop', group: 'sticker', d: 'M50 2 C50 2 14 44 14 66 C14 86 30 98 50 98 C70 98 86 86 86 66 C86 44 50 2 50 2 Z' },
  { key: 'leaf', label: 'Leaf', group: 'sticker', d: 'M6 94 C4 44 36 6 96 4 C96 62 62 96 6 94 Z' },
  { key: 'flower', label: 'Flower', group: 'sticker', d: `${petals(6, 26, 17)} ${circle(50, 50, 11)}` },
  { key: 'crown', label: 'Crown', group: 'sticker', d: 'M4 82 L10 24 L32 50 L50 14 L68 50 L90 24 L96 82 Z' },
  { key: 'house', label: 'Home', group: 'sticker', d: 'M50 4 L98 48 H84 V96 H16 V48 H2 Z' },
  { key: 'pin', label: 'Pin', group: 'sticker', evenOdd: true, d: `M50 98 C20 62 14 48 14 34 C14 14 30 2 50 2 C70 2 86 14 86 34 C86 48 80 62 50 98 Z ${circle(50, 34, 12)}` },
  { key: 'smile', label: 'Smile', group: 'sticker', evenOdd: true, d: `${circle(50, 50, 46)} ${circle(34, 40, 6)} ${circle(66, 40, 6)} M26 60 C32 80 68 80 74 60 C62 70 38 70 26 60 Z` },
  { key: 'paw', label: 'Paw', group: 'sticker', d: `${circle(24, 40, 10)} ${circle(42, 22, 10)} ${circle(62, 22, 10)} ${circle(80, 40, 10)} M50 46 C30 46 18 70 28 82 C36 92 44 84 50 84 C56 84 64 92 72 82 C82 70 70 46 50 46 Z` },
  { key: 'badge', label: 'Badge', group: 'sticker', evenOdd: true, d: `${star(16, 0.86)} ${circle(50, 50, 28)}` },
];

export const ICON_BY_KEY: Record<string, IconDef> = Object.fromEntries(ICONS.map((icon) => [icon.key, icon]));

/** Plain rectangles and friends are drawn natively; these are their keys. */
export const PRIMITIVES = [
  { key: 'rect', label: 'Rectangle' },
  { key: 'round', label: 'Rounded' },
  { key: 'ellipse', label: 'Circle' },
  { key: 'line', label: 'Line' },
] as const;

/** Smooth path through a stroke's points (quadratic through midpoints). */
export function strokePath(points: number[]) {
  if (points.length < 2) return '';
  if (points.length < 4) return `M${f(points[0])} ${f(points[1])} l0.01 0.01`;
  let d = `M${f(points[0])} ${f(points[1])}`;
  for (let i = 2; i < points.length - 2; i += 2) {
    const mx = (points[i] + points[i + 2]) / 2;
    const my = (points[i + 1] + points[i + 3]) / 2;
    d += ` Q${f(points[i])} ${f(points[i + 1])} ${f(mx)} ${f(my)}`;
  }
  const n = points.length;
  d += ` L${f(points[n - 2])} ${f(points[n - 1])}`;
  return d;
}
