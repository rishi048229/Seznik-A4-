import { useState, type ComponentProps, type KeyboardEvent } from 'react';

import { Field, type FieldProps } from './Form';

/**
 * Number boxes (the twin of the phone's src/components/form/number-field.tsx). The form keeps a number, but the box
 * must keep the text being typed: fed back from the number, "12." turns into "12", so 12.50 came out as 1250, and a
 * box with a minimum could never be emptied to type a new value.
 */
const parse = (text: string) => Number.parseFloat(text.replace(/,/g, ''));
const plain = (value: number) => (value ? String(value) : '');

/** `Field` for a value kept as a number (0 shows as empty). */
export function NumberField({
  value,
  onChange,
  max = Number.MAX_SAFE_INTEGER,
  kind = 'decimal',
  ...rest
}: { value: number; onChange: (value: number) => void; max?: number } & Omit<FieldProps, 'value' | 'onChange'>) {
  const [draft, setDraft] = useState<string | null>(null);
  // The typed text shows as long as it still means the stored number; a value from outside (another bill) replaces it.
  const text = draft !== null && (parse(draft) || 0) === value ? draft : plain(value);
  return (
    <Field
      {...rest}
      kind={kind}
      value={text}
      onChange={(typed) => {
        const next = parse(typed) || 0;
        setDraft(next > max ? String(max) : typed);
        onChange(Math.min(max, next));
      }}
    />
  );
}

type NumberInputProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** For the arrow keys. */
  step?: number;
  integer?: boolean;
  /** What an empty box means. Without it, an empty box changes nothing and the last number comes back on leaving. */
  empty?: number;
  /** How the number reads when the box is not being typed in. */
  format?: (value: number) => string;
} & Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type' | 'min' | 'max' | 'step'>;

/** A bare number box. Numbers under `min` or half typed ("-", "1.") wait; leaving the box shows the real value. */
export function NumberInput({ value, onChange, min, max, step = 1, integer, empty, format = String, ...rest }: NumberInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  function typed(raw: string) {
    const negative = (min === undefined || min < 0) && raw.trim().startsWith('-');
    const digits = raw.replace(integer ? /[^\d]/g : /[^\d.]/g, '');
    const dot = digits.indexOf('.');
    const text = (negative ? '-' : '') + (dot < 0 ? digits : digits.slice(0, dot + 1) + digits.slice(dot + 1).replace(/\./g, ''));
    const next = parse(text);
    if (!Number.isFinite(next)) {
      setDraft(text);
      if (!text && empty !== undefined) onChange(empty);
      return;
    }
    if (max !== undefined && next > max) {
      setDraft(String(max));
      onChange(max);
      return;
    }
    setDraft(text);
    if (min === undefined || next >= min) onChange(next);
  }

  function nudge(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    const next = Math.round((value + (event.key === 'ArrowUp' ? step : -step)) * 1000) / 1000;
    setDraft(null);
    onChange(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, next)));
  }

  return (
    <input
      {...rest}
      type="text"
      inputMode={integer ? 'numeric' : 'decimal'}
      autoComplete="off"
      value={draft ?? format(value)}
      onChange={(event) => typed(event.target.value)}
      onKeyDown={nudge}
      onBlur={() => setDraft(null)}
    />
  );
}
