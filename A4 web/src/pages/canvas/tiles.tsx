import { getTattooCatalog } from '@/constants/tattoos/catalog';
import { makeCode, makeImage, makeLine, makeShape, makeText } from '@/lib/canvas/factory';
import { ICONS } from '@/lib/canvas/icons';
import type { El } from '@/lib/canvas/types';
import type { ReactNode } from 'react';

/** Makes the element a tile adds; it gets the page size so frames can fit it. */
export type Maker = (pageW: number, pageH: number) => El | null;
export type TileDef = { id: string; label: string; make: Maker; art: ReactNode };

const registry = new Map<string, TileDef>();

function tile(def: TileDef) {
  registry.set(def.id, def);
  return def;
}

export function getTile(id: string) {
  return registry.get(id);
}

function IconArt({ d, evenOdd }: { d: string; evenOdd?: boolean }) {
  return (
    <svg width="34" height="34" viewBox="0 0 100 100" aria-hidden>
      <path d={d} fill="currentColor" fillRule={evenOdd ? 'evenodd' : 'nonzero'} />
    </svg>
  );
}

const type = (text: string, style: React.CSSProperties) => (
  <span className="cv-type-art" style={style}>
    {text}
  </span>
);

const TEXT_STYLES: { label: string; text: string; w: number; opts: Partial<Parameters<typeof makeText>[0]>; art: React.CSSProperties }[] = [
  { label: 'Heading', text: 'Heading', w: 120, opts: { size: 40, bold: true }, art: { fontWeight: 900, fontSize: 21 } },
  { label: 'Subheading', text: 'Subheading', w: 110, opts: { size: 24, bold: true }, art: { fontWeight: 700, fontSize: 16 } },
  { label: 'Body text', text: 'Add your text here', w: 100, opts: { size: 14 }, art: { fontSize: 13 } },
  { label: 'Caption', text: 'Small note', w: 60, opts: { size: 9, color: '#666666' }, art: { fontSize: 10, opacity: 0.7 } },
  { label: 'Price', text: '₹499', w: 80, opts: { size: 54, bold: true, align: 'center' }, art: { fontWeight: 900, fontSize: 22 } },
  { label: 'Handwritten', text: 'Hello!', w: 90, opts: { size: 30, font: 'casual' }, art: { fontFamily: "'Comic Sans MS','Coming Soon',cursive", fontSize: 19 } },
  { label: 'Serif title', text: 'Elegant', w: 110, opts: { size: 32, font: 'serif', italic: true }, art: { fontFamily: "'Noto Serif',Georgia,serif", fontStyle: 'italic', fontSize: 18 } },
  { label: 'हिंदी', text: 'नमस्ते', w: 100, opts: { size: 34, bold: true }, art: { fontWeight: 700, fontSize: 19 } },
  { label: 'Outlined box', text: 'Notice', w: 90, opts: { size: 20, bold: true, align: 'center' }, art: { fontWeight: 700, fontSize: 16 } },
];

export const TEXT_TILES = TEXT_STYLES.map((s) =>
  tile({
    id: `text:${s.label}`,
    label: s.label,
    make: () => makeText({ text: s.text, w: s.w, h: 14, ...s.opts }),
    art: type(s.label === 'Body text' ? 'Add text' : s.text, s.art),
  })
);

const box = (style: React.CSSProperties) => <span className="cv-glyph" style={style} />;
const frame = (inset: number, extra: Partial<Parameters<typeof makeShape>[0]>): Maker => (pw, ph) =>
  makeShape({ kind: 'rect', x: inset, y: inset, w: pw - inset * 2, h: ph - inset * 2, fill: '', stroke: '#000000', strokeW: 1.2, ...extra });

export const SHAPE_TILES: TileDef[] = [
  tile({ id: 'shape:rect', label: 'Rectangle', make: () => makeShape({ kind: 'rect', w: 50, h: 36 }), art: box({ background: 'currentColor' }) }),
  tile({ id: 'shape:round', label: 'Rounded', make: () => makeShape({ kind: 'round', w: 50, h: 36, radius: 6 }), art: box({ background: 'currentColor', borderRadius: 9 }) }),
  tile({ id: 'shape:circle', label: 'Circle', make: () => makeShape({ kind: 'ellipse', w: 40, h: 40 }), art: box({ background: 'currentColor', borderRadius: 999, width: 34 }) }),
  tile({ id: 'shape:line', label: 'Line', make: () => makeLine({ w: 70, h: 4 }), art: box({ background: 'currentColor', height: 3, borderRadius: 2 }) }),
  tile({ id: 'shape:dashed', label: 'Dashed line', make: () => makeLine({ w: 70, h: 4, dash: true }), art: box({ borderTop: '3px dashed currentColor', height: 0 }) }),
  tile({ id: 'shape:border', label: 'Border', make: frame(5, {}), art: box({ border: '2px solid currentColor' }) }),
  tile({ id: 'shape:thick', label: 'Thick border', make: frame(5, { strokeW: 3 }), art: box({ border: '4px solid currentColor' }) }),
  tile({ id: 'shape:soft', label: 'Soft border', make: frame(6, { kind: 'round', radius: 8 }), art: box({ border: '2px solid currentColor', borderRadius: 9 }) }),
  tile({ id: 'shape:dashedborder', label: 'Dashed border', make: frame(6, { dash: true, strokeW: 0.8 }), art: box({ border: '2px dashed currentColor' }) }),
  ...ICONS.filter((i) => i.group === 'shape').map((icon) =>
    tile({ id: `shape:${icon.key}`, label: icon.label, make: () => makeShape({ kind: icon.key, w: 44, h: 44 }), art: <IconArt d={icon.d} evenOdd={icon.evenOdd} /> })
  ),
];

export const STICKER_TILES: TileDef[] = ICONS.filter((i) => i.group === 'sticker').map((icon) =>
  tile({ id: `sticker:${icon.key}`, label: icon.label, make: () => makeShape({ kind: icon.key, w: 36, h: 36 }), art: <IconArt d={icon.d} evenOdd={icon.evenOdd} /> })
);

export const CODE_TILES: TileDef[] = [
  tile({ id: 'code:qr', label: 'QR code', make: () => makeCode({ kind: 'qr' }), art: <span className="cv-emoji">▣</span> }),
  tile({ id: 'code:barcode', label: 'Barcode', make: () => makeCode({ kind: 'barcode' }), art: <span className="cv-emoji">▮▯▮▮▯</span> }),
  tile({ id: 'code:wifi', label: 'Wi-Fi QR', make: () => makeCode({ kind: 'qr', value: 'WIFI:T:WPA;S:NetworkName;P:password;;', w: 44, h: 44 }), art: <span className="cv-emoji">◉</span> }),
  tile({
    id: 'code:today',
    label: 'Today',
    make: () => makeText({ text: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }), w: 80, size: 14 }),
    art: <span className="cv-emoji">31</span>,
  }),
];

/** The flash library, as tiles (its PNGs are bundled URLs on the web). Built once. */
let flash: TileDef[] | null = null;
export function flashTiles() {
  flash ??= getTattooCatalog().map((design) =>
    tile({
      id: `flash:${design.id}`,
      label: design.name,
      make: () => makeImage({ uri: String(design.image), tattooId: design.id, w: 60, h: 60, fit: 'contain', aspect: 1 }),
      art: <img src={String(design.image)} alt="" loading="lazy" draggable={false} />,
    })
  );
  return flash;
}

export type TrayTab = 'text' | 'shapes' | 'stickers' | 'photos' | 'flash' | 'codes' | 'draw' | 'page' | 'layers';
