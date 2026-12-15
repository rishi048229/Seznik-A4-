import { Ban } from 'lucide-react';
import type { ReactNode } from 'react';

import { PALETTE } from '@/lib/canvas/factory';

export function Swatches({ value, onPick, colors = PALETTE, none }: { value: string; onPick: (color: string) => void; colors?: string[]; none?: boolean }) {
  return (
    <div className="cv-swatches" role="listbox" aria-label="Colour">
      {none ? (
        <button type="button" className={`cv-swatch none${value === '' ? ' on' : ''}`} onClick={() => onPick('')} aria-label="None" title="None">
          <Ban size={14} />
        </button>
      ) : null}
      {colors.map((color) => (
        <button
          key={color}
          type="button"
          role="option"
          aria-selected={value.toLowerCase() === color.toLowerCase()}
          className={`cv-swatch${value.toLowerCase() === color.toLowerCase() ? ' on' : ''}`}
          style={{ background: color }}
          aria-label={color}
          title={color}
          onClick={() => onPick(color)}
        />
      ))}
      <label className="cv-swatch custom" title="Any colour">
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(event) => onPick(event.target.value)} aria-label="Pick any colour" />
      </label>
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
}) {
  return (
    <label className="cv-slider">
      <span className="cv-slider-head">
        <span>{label}</span>
        <b>{format ? format(value) : value}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { key: T; label: ReactNode; title?: string }[]; onChange: (value: T) => void; label?: string }) {
  return (
    <div className="cv-seg" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button key={option.key} type="button" role="radio" aria-checked={option.key === value} title={option.title} className={option.key === value ? 'on' : ''} onClick={() => onChange(option.key)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="cv-field">
      <span className="cv-field-label">{label}</span>
      {children}
    </div>
  );
}

export function IconBtn({
  children,
  label,
  onClick,
  active,
  danger,
  disabled,
  text,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
  /** Show the label beside the icon. */
  text?: boolean;
}) {
  return (
    <button type="button" className={`cv-icon-btn${active ? ' on' : ''}${danger ? ' danger' : ''}${text ? ' with-text' : ''}`} aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      {children}
      {text ? <span>{label}</span> : null}
    </button>
  );
}

export function NumberBox({ label, value, onChange, step = 0.5, min, max, unit }: { label: string; value: number; onChange: (value: number) => void; step?: number; min?: number; max?: number; unit?: string }) {
  return (
    <label className="cv-num">
      <span>{label}</span>
      <input
        type="number"
        inputMode="decimal"
        step={step}
        min={min}
        max={max}
        value={Number.isFinite(value) ? Math.round(value * 10) / 10 : 0}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next)) onChange(max !== undefined ? Math.min(max, next) : next);
        }}
      />
      {unit ? <em>{unit}</em> : null}
    </label>
  );
}
