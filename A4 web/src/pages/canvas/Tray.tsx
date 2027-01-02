import { Morph, Brush, Camera, FileImage, FileSpreadsheet, PenTool, Image as ImageIcon, Layers, Lock, LockOpen, Maximize2, Search, Shapes, Smile, Sparkles, Trash2, Type, QrCode, File as PageIcon } from '~/components/icons/glyph';
import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { getTattooCatalog, matchesQuery } from '@/constants/tattoos/catalog';
import { BG_PALETTE, PALETTE } from '@/lib/canvas/factory';
import { furnitureOf, PAGE_NUMBER_STYLES, type PageFurniture, type PageNumberStyle } from '@/lib/canvas/furniture';
import { ICONS } from '@/lib/canvas/icons';
import type { Align, Doc, El, Page, PatternKind } from '@/lib/canvas/types';

import { Field, IconBtn, Seg, Slider, Swatches } from './controls';
import { QrWizard } from './QrWizard';
import { TILE_MIME } from './Scene';
import { CODE_TILES, flashTiles, SHAPE_TILES, STICKER_TILES, TEXT_TILES, type TileDef, type TrayTab } from './tiles';

export type Brush = { color: string; width: number };
export type TouchDrag = { label: string; x: number; y: number } | null;

const TABS: { key: TrayTab; label: string; icon: ReactNode }[] = [
  { key: 'text', label: 'Text', icon: <Type size={16} /> },
  { key: 'shapes', label: 'Shapes', icon: <Shapes size={16} /> },
  { key: 'stickers', label: 'Stickers', icon: <Smile size={16} /> },
  { key: 'photos', label: 'Photos', icon: <ImageIcon size={16} /> },
  { key: 'flash', label: 'Flash', icon: <Sparkles size={16} /> },
  { key: 'codes', label: 'Codes', icon: <QrCode size={16} /> },
  { key: 'draw', label: 'Draw', icon: <Brush size={16} /> },
  { key: 'page', label: 'Page', icon: <PageIcon size={16} /> },
  { key: 'layers', label: 'Layers', icon: <Layers size={16} /> },
];

type Props = {
  doc: Doc;
  page: Page;
  selectedId: string;
  tab: TrayTab;
  onTab: (tab: TrayTab) => void;
  brush: Brush;
  onBrush: (brush: Brush) => void;
  onAdd: (tileId: string) => void;
  onUpload: (files: File[]) => void;
  onPage: (patch: Partial<Page>) => void;
  onSize: () => void;
  onSelect: (id: string) => void;
  onToggleLock: (id: string) => void;
  onDelete: (id: string) => void;
  onTouchDrag: (drag: TouchDrag) => void;
  onDropAt: (tileId: string, clientX: number, clientY: number) => void;
  /** A QR code from the wizard, with an optional caption under it. */
  onAddQr: (value: string, caption: string) => void;
  onFurniture: (patch: Partial<PageFurniture>) => void;
  safeGuide: boolean;
  onSafeGuide: (on: boolean) => void;
  /** Opens "My details" (fills the blanks of the design). */
  onMyDetails: () => void;
  onFillList: () => void;
};

export function Tray(props: Props) {
  const { tab, onTab } = props;
  return (
    <div className="cv-tray">
      <div className="cv-tabs" role="tablist" aria-label="Elements">
        {TABS.map((item) => (
          <button key={item.key} type="button" role="tab" aria-selected={item.key === tab} className={`cv-tab${item.key === tab ? ' on' : ''}`} onClick={() => onTab(item.key)}>
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>
      <div className="cv-tray-body">{panel(props)}</div>
    </div>
  );
}

function panel(p: Props): ReactNode {
  switch (p.tab) {
    case 'text':
      return <Grid tiles={TEXT_TILES} {...p} />;
    case 'shapes':
      return <Grid tiles={SHAPE_TILES} {...p} />;
    case 'stickers':
      return <Grid tiles={STICKER_TILES} {...p} />;
    case 'codes':
      return <CodesPanel {...p} />;
    case 'photos':
      return <PhotosPanel {...p} />;
    case 'flash':
      return <FlashPanel {...p} />;
    case 'draw':
      return <DrawPanel {...p} />;
    case 'page':
      return <PagePanel {...p} />;
    default:
      return <LayersPanel {...p} />;
  }
}

/* ---------- tiles: click or tap to add, drag (mouse) or press-and-drag (touch) to place ---------- */

const Tile = memo(function Tile({ def, onAdd, onTouchDrag, onDropAt }: { def: TileDef } & Pick<Props, 'onAdd' | 'onTouchDrag' | 'onDropAt'>) {
  const ref = useRef<HTMLButtonElement>(null);
  const hold = useRef({ timer: 0, dragging: false, suppress: false, x: 0, y: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Once a press turns into a drag, the browser must not also scroll the tray.
    const block = (event: TouchEvent) => {
      if (hold.current.dragging) event.preventDefault();
    };
    el.addEventListener('touchmove', block, { passive: false });
    return () => el.removeEventListener('touchmove', block);
  }, []);

  function onPointerDown(event: React.PointerEvent<HTMLButtonElement>) {
    if (event.pointerType === 'mouse') return;
    const h = hold.current;
    h.x = event.clientX;
    h.y = event.clientY;
    h.suppress = false;
    window.clearTimeout(h.timer);
    const pointerId = event.pointerId;
    h.timer = window.setTimeout(() => {
      h.dragging = true;
      h.suppress = true;
      navigator.vibrate?.(8);
      onTouchDrag({ label: def.label, x: h.x, y: h.y });
      const move = (e: PointerEvent) => {
        if (e.pointerId !== pointerId) return;
        h.x = e.clientX;
        h.y = e.clientY;
        onTouchDrag({ label: def.label, x: e.clientX, y: e.clientY });
      };
      const end = (e: PointerEvent) => {
        if (e.pointerId !== pointerId) return;
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', end);
        window.removeEventListener('pointercancel', end);
        h.dragging = false;
        onTouchDrag(null);
        if (e.type === 'pointerup') onDropAt(def.id, e.clientX, e.clientY);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
    }, 260);
  }
  function cancelHold(event: React.PointerEvent<HTMLButtonElement>) {
    const h = hold.current;
    if (h.dragging) return;
    // Moving first means the person is scrolling the tray, not dragging a tile.
    if (event.type === 'pointermove' && Math.hypot(event.clientX - h.x, event.clientY - h.y) < 9) return;
    window.clearTimeout(h.timer);
  }

  return (
    <button
      ref={ref}
      type="button"
      className="cv-tile"
      draggable
      aria-label={`Add ${def.label}`}
      title={`${def.label}: click to add, or drag it onto the page`}
      onDragStart={(event) => {
        event.dataTransfer.setData(TILE_MIME, def.id);
        event.dataTransfer.effectAllowed = 'copy';
      }}
      onClick={() => {
        if (hold.current.suppress) {
          hold.current.suppress = false;
          return;
        }
        onAdd(def.id);
      }}
      onPointerDown={onPointerDown}
      onPointerMove={cancelHold}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onContextMenu={(event) => event.preventDefault()}>
      <span className="cv-tile-art">{def.art}</span>
      <span className="cv-tile-label">{def.label}</span>
    </button>
  );
});

function Grid({ tiles, onAdd, onTouchDrag, onDropAt }: { tiles: TileDef[] } & Pick<Props, 'onAdd' | 'onTouchDrag' | 'onDropAt'>) {
  return (
    <div className="cv-tiles">
      {tiles.map((def) => (
        <Tile key={def.id} def={def} onAdd={onAdd} onTouchDrag={onTouchDrag} onDropAt={onDropAt} />
      ))}
    </div>
  );
}

/* ---------- panels ---------- */

function CodesPanel(p: Props) {
  const [caption, setCaption] = useState(true);
  return (
    <div className="cv-panel">
      <Grid tiles={CODE_TILES} {...p} />
      <p className="cv-subhead">QR wizard</p>
      <QrWizard submitLabel="Add this QR code" onDone={(value, text) => p.onAddQr(value, caption ? text : '')} />
      <label className="cv-check">
        <input type="checkbox" checked={caption} onChange={(event) => setCaption(event.target.checked)} /> Print a line under it (“Scan to pay ₹250”)
      </label>
      <p className="cv-note">Pick a code on the page to change what it says.</p>
    </div>
  );
}

function PhotosPanel({ onUpload }: Props) {
  const files = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const svgInput = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div className="cv-panel">
      <div
        className={`cv-drop${over ? ' over' : ''}`}
        onDragOver={(event) => {
          if (event.dataTransfer.types.includes('Files')) {
            event.preventDefault();
            setOver(true);
          }
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          onUpload([...event.dataTransfer.files]);
        }}>
        <FileImage size={26} />
        <b>Drop pictures here</b>
        <span>or drop them straight onto the page</span>
        <div className="cv-row">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => files.current?.click()}>
            <ImageIcon size={16} /> Choose photos
          </button>
          <button type="button" className="btn btn-ghost btn-sm cv-only-touch" onClick={() => camera.current?.click()}>
            <Camera size={16} /> Camera
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => svgInput.current?.click()}>
            <PenTool size={16} /> Upload SVG
          </button>
        </div>
        <input
          ref={svgInput}
          type="file"
          accept=".svg,image/svg+xml"
          multiple
          hidden
          onChange={(event) => {
            onUpload([...(event.target.files ?? [])]);
            event.target.value = '';
          }}
        />
        <input
          ref={files}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => {
            onUpload([...(event.target.files ?? [])]);
            event.target.value = '';
          }}
        />
        <input
          ref={camera}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(event) => {
            onUpload([...(event.target.files ?? [])]);
            event.target.value = '';
          }}
        />
      </div>
      <p className="cv-note">Tap a photo on the page to adjust it. Grey or black &amp; white suits the printer best.</p>
      <p className="cv-note">SVG logos and line art stay sharp at any size: set the exact size in mm, cm or inches, recolour it, make it black only for the thermal printer, or tile copies as stickers.</p>
    </div>
  );
}

function FlashPanel(p: Props) {
  const [query, setQuery] = useState('');
  const all = useMemo(() => flashTiles(), []);
  const matching = useMemo(() => {
    if (!query.trim()) return all;
    const ids = new Set(getTattooCatalog().filter((design) => matchesQuery(design, query)).map((design) => `flash:${design.id}`));
    return all.filter((def) => ids.has(def.id));
  }, [all, query]);
  return (
    <div className="cv-panel flush">
      <label className="cv-search">
        <Search size={15} />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search designs" aria-label="Search flash designs" />
      </label>
      {matching.length === 0 ? <p className="cv-note">No designs match “{query}”.</p> : <Grid tiles={matching} {...p} />}
    </div>
  );
}

function DrawPanel({ brush, onBrush }: Props) {
  return (
    <div className="cv-panel">
      <p className="cv-note">Draw on the page with the mouse, a pen or your finger. Each stroke is its own element: select it to move or delete it.</p>
      <Field label="Pen colour">
        <Swatches value={brush.color} onPick={(color) => onBrush({ ...brush, color })} colors={PALETTE.slice(0, 12)} />
      </Field>
      <Slider label="Pen width" value={brush.width} min={0.3} max={6} step={0.1} onChange={(width) => onBrush({ ...brush, width })} format={(v) => `${v.toFixed(1)} mm`} />
    </div>
  );
}

const PATTERNS: { key: PatternKind; label: string }[] = [
  { key: 'none', label: 'Plain' },
  { key: 'dots', label: 'Dots' },
  { key: 'grid', label: 'Grid' },
  { key: 'lines', label: 'Ruled' },
  { key: 'checks', label: 'Checks' },
];

const ALIGNS: { key: Align; label: string }[] = [
  { key: 'left', label: 'Left' },
  { key: 'center', label: 'Centre' },
  { key: 'right', label: 'Right' },
];

function FurniturePanel({ doc, onFurniture }: Props) {
  const f = furnitureOf(doc);
  return (
    <>
      <p className="cv-subhead">Header, footer &amp; page numbers</p>
      <p className="cv-note">Shown on every page and printed with it.</p>
      <label className="cv-form">
        <span>Header</span>
        <input className="input" value={f.header} placeholder="e.g. Office of the District Collector" onChange={(event) => onFurniture({ header: event.target.value })} />
      </label>
      <label className="cv-form">
        <span>Footer</span>
        <input className="input" value={f.footer} placeholder="e.g. Ref. no. 123/2026" onChange={(event) => onFurniture({ footer: event.target.value })} />
      </label>
      <Field label="Page numbers">
        <Seg<PageNumberStyle> value={f.numbers} options={PAGE_NUMBER_STYLES} onChange={(numbers) => onFurniture({ numbers })} label="Page numbers" />
      </Field>
      {f.numbers !== 'none' ? (
        <Field label="Number position">
          <Seg<Align> value={f.numbersAt} options={ALIGNS} onChange={(numbersAt) => onFurniture({ numbersAt })} label="Number position" />
        </Field>
      ) : null}
      {f.header || f.footer ? (
        <Field label="Text position">
          <Seg<Align> value={f.align} options={ALIGNS} onChange={(align) => onFurniture({ align })} label="Header and footer position" />
        </Field>
      ) : null}
      <Slider label="Text size" value={f.size} min={6} max={16} step={0.5} onChange={(size) => onFurniture({ size })} format={(v) => `${v} pt`} />
      <label className="cv-check">
        <input type="checkbox" checked={f.rule} onChange={(event) => onFurniture({ rule: event.target.checked })} /> Thin line under the header and over the footer
      </label>
      <label className="cv-check">
        <input type="checkbox" checked={f.skipFirst} onChange={(event) => onFurniture({ skipFirst: event.target.checked })} /> Not on the first page (cover)
      </label>
    </>
  );
}

function PagePanel(p: Props) {
  const { page, onPage, onSize, doc } = p;
  return (
    <div className="cv-panel">
      <div className="cv-between">
        <b>
          {Math.round(doc.w)} × {Math.round(doc.h)} mm
        </b>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onSize}>
          <Maximize2 size={15} /> Page size
        </button>
      </div>
      <Field label="Background">
        <Swatches value={page.bg} onPick={(bg) => onPage({ bg })} colors={[...BG_PALETTE, ...PALETTE.slice(6)]} />
      </Field>
      <Field label="Pattern">
        <Seg value={page.pattern} options={PATTERNS} onChange={(pattern) => onPage({ pattern })} label="Pattern" />
      </Field>
      {page.pattern !== 'none' ? (
        <>
          <Slider label="Spacing" value={page.patternGap} min={2} max={20} step={0.5} onChange={(patternGap) => onPage({ patternGap })} format={(v) => `${v} mm`} />
          <Swatches value={page.patternColor} onPick={(patternColor) => onPage({ patternColor })} colors={['#C3CAC6', '#999999', '#666666', '#000000', '#F5B800', '#1F6FEB']} />
        </>
      ) : null}
      <label className="cv-check">
        <input type="checkbox" checked={p.safeGuide} onChange={(event) => p.onSafeGuide(event.target.checked)} /> Show the safe print area (dashed line)
      </label>
      <p className="cv-note">Keep text and codes inside the dashed line: the printer cannot reach the very edge of the paper.</p>
      <button type="button" className="btn btn-ghost btn-sm" onClick={p.onMyDetails}>
        Fill my details into this design
      </button>
      <button type="button" className="btn btn-ghost btn-sm" onClick={p.onFillList}>
        <FileSpreadsheet size={16} /> Fill from a list (Excel)
      </button>
      <p className="cv-note">One design and a list of names make one page each: certificates, ID cards, labels.</p>
      <FurniturePanel {...p} />
    </div>
  );
}

export function summary(el: El) {
  if (el.type === 'text') return el.text.replace(/\s+/g, ' ').slice(0, 28) || 'Text';
  if (el.type === 'shape') return el.kind === 'rect' ? 'Rectangle' : el.kind === 'round' ? 'Rounded box' : el.kind === 'ellipse' ? 'Circle' : el.kind === 'line' ? 'Line' : (ICONS.find((i) => i.key === el.kind)?.label ?? 'Shape');
  if (el.type === 'image') return el.tattooId ? 'Flash design' : 'Photo';
  if (el.type === 'code') return el.kind === 'qr' ? 'QR code' : 'Barcode';
  if (el.type === 'svg') return el.name ? `SVG · ${el.name.slice(0, 22)}` : 'SVG';
  return 'Drawing';
}

function LayersPanel({ page, selectedId, onSelect, onToggleLock, onDelete }: Props) {
  const items = [...page.elements].reverse();
  if (items.length === 0) return <p className="cv-note pad">Nothing on this page yet. Add text, shapes, photos or stickers from the other tabs.</p>;
  return (
    <ul className="cv-layers">
      {items.map((el) => (
        <li key={el.id} className={el.id === selectedId ? 'on' : ''}>
          <button type="button" className="cv-layer-main" onClick={() => onSelect(el.id)} aria-label={`Select ${summary(el)}`}>
            <span className="cv-layer-type">{el.type}</span>
            <span className="cv-layer-name">{summary(el)}</span>
          </button>
          <IconBtn label={el.locked ? 'Unlock' : 'Lock'} onClick={() => onToggleLock(el.id)} active={!!el.locked}>
            <Morph when={el.locked} on={Lock} off={LockOpen} size={16} />
          </IconBtn>
          <IconBtn label="Delete" danger onClick={() => onDelete(el.id)}>
            <Trash2 size={16} />
          </IconBtn>
        </li>
      ))}
    </ul>
  );
}
