/**
 * Inspector sections for an imported SVG: exact size in mm / cm / in with the aspect lock, turn and
 * flip, colours (all or one at a time), the print look (black only, invert, outline, line width),
 * crop to the drawing and "tile copies on the page".
 */
import { FlipHorizontal2, FlipVertical2, Grid3x3, LayoutGrid, Link2, Link2Off, RotateCcw, RotateCw, Undo2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { PALETTE } from '@/lib/canvas/factory';
import { LENGTH_UNITS, SVG_LOOK_RESET, fromUnit, svgColors, svgCrop, svgLockAspect, svgLookChanged, svgResize, toUnit, type LengthUnit } from '@/lib/canvas/svg';
import type { El, SvgEl } from '@/lib/canvas/types';

import { Field, IconBtn, Seg, Slider, Swatches } from './controls';
import './templates.css';

type Patch = (patch: Partial<El>, key?: string) => void;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="cv-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

/** A number in the chosen unit; commits on every valid change (the store coalesces by key). */
function UnitBox({ label, mm, unit, onChange }: { label: string; mm: number; unit: LengthUnit; onChange: (mm: number) => void }) {
  const step = LENGTH_UNITS.find((u) => u.key === unit)?.step ?? 1;
  return (
    <label className="cv-num">
      <span>{label}</span>
      <input
        type="number"
        inputMode="decimal"
        step={step}
        min={0}
        value={toUnit(mm, unit)}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next) && next > 0) onChange(fromUnit(next, unit));
        }}
      />
      <em>{unit}</em>
    </label>
  );
}

let lastUnit: LengthUnit = 'mm';
const INKS = PALETTE.slice(0, 8);

export function SvgSections({ el, patch, onTile }: { el: SvgEl; patch: Patch; onTile?: (count: number, gap: number) => void }) {
  const [unit, setUnitState] = useState<LengthUnit>(lastUnit);
  const setUnit = (u: LengthUnit) => {
    lastUnit = u;
    setUnitState(u);
  };
  const colors = svgColors(el.markup);
  const locked = el.lockAspect !== false;
  const crop = el.crop ?? { l: 0, t: 0, r: 0, b: 0 };
  const cropped = crop.l > 0 || crop.t > 0 || crop.r > 0 || crop.b > 0;
  const turn = (by: number) => patch({ rot: (((Math.round(el.rot) + by) % 360) + 360) % 360 });
  const setOne = (from: string, to: string) => {
    const recolor = { ...el.recolor };
    if (!to || to.toLowerCase() === from) delete recolor[from];
    else recolor[from] = to;
    patch({ recolor }, `rc${from}`);
  };

  return (
    <>
      <Section title="Size on paper">
        <Seg<LengthUnit> value={unit} label="Unit" options={LENGTH_UNITS.map((u) => ({ key: u.key, label: u.label }))} onChange={setUnit} />
        <div className="cv-nums cv-svg-size">
          <UnitBox label="W" mm={el.w} unit={unit} onChange={(mm) => patch(svgResize(el, 'w', mm), 'svgw')} />
          <IconBtn label={locked ? 'Proportions locked: click to stretch freely' : 'Proportions free: click to lock'} active={locked} onClick={() => patch(svgLockAspect(el, !locked))}>
            {locked ? <Link2 size={16} /> : <Link2Off size={16} />}
          </IconBtn>
          <UnitBox label="H" mm={el.h} unit={unit} onChange={(mm) => patch(svgResize(el, 'h', mm), 'svgh')} />
        </div>
        <div className="cv-btn-row" aria-label="Turn and flip">
          <IconBtn label="Turn left 90°" onClick={() => turn(-90)}>
            <RotateCcw size={16} />
          </IconBtn>
          <IconBtn label="Turn right 90°" onClick={() => turn(90)}>
            <RotateCw size={16} />
          </IconBtn>
          <IconBtn label="Flip left to right" active={el.flipX} onClick={() => patch({ flipX: !el.flipX })}>
            <FlipHorizontal2 size={16} />
          </IconBtn>
          <IconBtn label="Flip upside down" active={el.flipY} onClick={() => patch({ flipY: !el.flipY })}>
            <FlipVertical2 size={16} />
          </IconBtn>
        </div>
      </Section>

      <Section title="Colours">
        {colors.length > 1 ? (
          <div className="cv-svg-colors" aria-label="Colours in this drawing">
            {colors.map((c) => {
              const to = el.recolor[c] ?? c;
              return (
                <label key={c} className="cv-svg-color" title={`Change ${c}`}>
                  <span className="cv-svg-dot" style={{ background: c }} />
                  <span aria-hidden>→</span>
                  <span className="cv-svg-dot pick" style={{ background: to }}>
                    <input type="color" value={/^#[0-9a-f]{6}$/i.test(to) ? to : '#000000'} onChange={(event) => setOne(c, event.target.value)} aria-label={`New colour for ${c}`} />
                  </span>
                  {el.recolor[c] ? (
                    <button type="button" className="cv-svg-undo" aria-label={`Back to ${c}`} onClick={() => setOne(c, '')}>
                      <Undo2 size={12} />
                    </button>
                  ) : null}
                </label>
              );
            })}
          </div>
        ) : null}
        <Field label="All fills (⊘ keeps the file's colours)">
          <Swatches value={el.fillAll} onPick={(fillAll) => patch({ fillAll }, 'fa')} colors={INKS} none />
        </Field>
        <Field label="All lines">
          <Swatches value={el.strokeAll} onPick={(strokeAll) => patch({ strokeAll }, 'sa')} colors={INKS} none />
        </Field>
      </Section>

      <Section title="Print look">
        <div className="cv-toggles">
          <button type="button" className={el.mono ? 'on' : ''} aria-pressed={el.mono} onClick={() => patch({ mono: !el.mono })}>
            Black only
          </button>
          <button type="button" className={el.invert ? 'on' : ''} aria-pressed={el.invert} onClick={() => patch({ invert: !el.invert })}>
            Invert
          </button>
          <button type="button" className={el.outline ? 'on' : ''} aria-pressed={el.outline} onClick={() => patch({ outline: !el.outline })}>
            Outline only
          </button>
          <button type="button" disabled={!svgLookChanged(el)} onClick={() => patch(SVG_LOOK_RESET)}>
            Reset
          </button>
        </div>
        <Slider label="Line width" value={el.strokeMm} min={0} max={3} step={0.05} onChange={(strokeMm) => patch({ strokeMm }, 'svgsw')} format={(v) => (v === 0 ? 'As in file' : `${v.toFixed(2)} mm`)} />
        <p className="cv-note">Black only prints sharpest on the thermal printer: light colours turn white, everything else solid black.</p>
      </Section>

      <Section title="Crop">
        <Slider label="Left" value={crop.l} min={0} max={0.45} step={0.01} onChange={(l) => patch(svgCrop(el, { ...crop, l }), 'cl')} format={(v) => `${Math.round(v * 100)}%`} />
        <Slider label="Right" value={crop.r} min={0} max={0.45} step={0.01} onChange={(r) => patch(svgCrop(el, { ...crop, r }), 'cr')} format={(v) => `${Math.round(v * 100)}%`} />
        <Slider label="Top" value={crop.t} min={0} max={0.45} step={0.01} onChange={(t) => patch(svgCrop(el, { ...crop, t }), 'ct')} format={(v) => `${Math.round(v * 100)}%`} />
        <Slider label="Bottom" value={crop.b} min={0} max={0.45} step={0.01} onChange={(b) => patch(svgCrop(el, { ...crop, b }), 'cb')} format={(v) => `${Math.round(v * 100)}%`} />
        {cropped ? (
          <div className="cv-toggles">
            <button type="button" onClick={() => patch(svgCrop(el, { l: 0, t: 0, r: 0, b: 0 }))}>
              Show the whole drawing
            </button>
          </div>
        ) : null}
      </Section>

      {onTile ? <TileSection onTile={onTile} /> : null}
    </>
  );
}

let lastCount = 8;
let lastGap = 4;

function TileSection({ onTile }: { onTile: (count: number, gap: number) => void }) {
  const [count, setCountState] = useState(lastCount);
  const [gap, setGapState] = useState(lastGap);
  return (
    <Section title="Copies on the page">
      <div className="cv-nums">
        <label className="cv-num">
          <span>Copies</span>
          <input
            type="number"
            min={2}
            max={200}
            step={1}
            value={count}
            onChange={(event) => {
              const v = Math.max(2, Math.min(200, Math.round(Number(event.target.value) || 2)));
              lastCount = v;
              setCountState(v);
            }}
          />
        </label>
      </div>
      <Slider
        label="Gap"
        value={gap}
        min={0}
        max={20}
        step={0.5}
        onChange={(v) => {
          lastGap = v;
          setGapState(v);
        }}
        format={(v) => `${v} mm`}
      />
      <div className="cv-btn-row">
        <IconBtn label={`Tile ${count} copies`} text onClick={() => onTile(count, gap)}>
          <Grid3x3 size={16} />
        </IconBtn>
        <IconBtn label="Fill the page" text onClick={() => onTile(0, gap)}>
          <LayoutGrid size={16} />
        </IconBtn>
      </div>
      <p className="cv-note">Lays copies out in a grid at this size: for stickers, labels and badges.</p>
    </Section>
  );
}
