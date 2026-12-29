import { Minus, Plus } from '~/components/icons/glyph';

import './kids.css';

/** A − value + control for small whole numbers (pages, tables, rows). */
export function Stepper({
  label,
  value,
  min = 1,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="field">
      <span>{label}</span>
      <div className="stepper">
        <button type="button" className="stepper-btn" aria-label={`Less ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>
          <Minus size={16} />
        </button>
        <span className="stepper-value" aria-live="polite">
          {value}
        </span>
        <button type="button" className="stepper-btn" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}
