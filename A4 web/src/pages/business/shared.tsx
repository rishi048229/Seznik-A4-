import { type ReactNode, useState } from 'react';

import { STATES } from '@/lib/bills/gst';
import type { BusinessProfile } from '@/lib/bills/types';

/** localStorage key (via useStoredState) for the seller details the bill maker saves. */
export const BUSINESS_KEY = 'bills.business';

/** Same defaults as the phone app's EMPTY_PROFILE (lib/bills/store.ts, which needs Expo). */
export const EMPTY_PROFILE: BusinessProfile = {
  name: '',
  address: '',
  state: '',
  gstin: '',
  phone: '',
  email: '',
  upiId: '',
  bankName: '',
  accountNo: '',
  ifsc: '',
  terms: 'Goods once sold will not be taken back.',
  prefix: 'INV',
  counters: {},
  signature: [],
  composition: false,
  billTemplate: 'classic',
};

/** The saved business details, for pages that only read them (shop kit, visiting card…). */
export function readBusiness(): BusinessProfile {
  try {
    const saved = localStorage.getItem(`a4.${BUSINESS_KEY}`);
    return saved ? { ...EMPTY_PROFILE, ...(JSON.parse(saved) as Partial<BusinessProfile>) } : EMPTY_PROFILE;
  } catch {
    return EMPTY_PROFILE;
  }
}

/** Reads a typed number, ignoring ₹, commas and spaces. */
export function num(text: string) {
  const value = Number(text.replace(/[^\d.]/g, ''));
  return Number.isFinite(value) ? value : 0;
}

/** Shows a number in a text box without a "0" getting in the way of typing. */
export function shown(value: number) {
  return value ? String(value) : '';
}

export function newId(prefix: string) {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** A plain dropdown styled like the other inputs. */
export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  hint,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  hint?: string;
}) {
  return (
    <label className="field">
      <span>
        {label} {hint ? <em className="hint">· {hint}</em> : null}
      </span>
      <select className="input" value={value} onChange={(event) => onChange(event.target.value as T)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function StateSelect({ label, value, onChange, empty = 'Choose a state' }: { label: string; value: string; onChange: (code: string) => void; empty?: string }) {
  return (
    <SelectField
      label={label}
      value={value}
      onChange={onChange}
      options={[{ value: '', label: empty }, ...STATES.map((state) => ({ value: state.code, label: `${state.name} (${state.code})` }))]}
    />
  );
}

/** A collapsible card, for details people fill once (business details). `open` is only how it starts: typing in it must not fold it. */
export function Fold({ title, summary, open, children }: { title: string; summary?: string; open?: boolean; children: ReactNode }) {
  const [shown, setShown] = useState(Boolean(open));
  return (
    <details
      className="card group biz-fold"
      open={shown}
      onToggle={(event) => {
        const now = event.currentTarget.open;
        // What was just opened must be seen without scrolling for it. (One that starts open fires this too: `shown` is already true.)
        if (now && !shown) event.currentTarget.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        setShown(now);
      }}>
      <summary>
        <span className="group-title">{title}</span>
        {summary ? <span className="caption">{summary}</span> : null}
      </summary>
      <div className="biz-fold-body">{children}</div>
    </details>
  );
}

/** Small error line under a field. */
export function FieldError({ children }: { children?: ReactNode }) {
  return children ? <p className="biz-error">{children}</p> : null;
}
