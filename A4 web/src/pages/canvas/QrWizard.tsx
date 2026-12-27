import { useState } from 'react';

import { QR_TYPES, parseQr, qrCaption, qrProblem, qrType, qrValue, type QrKind, type QrValues } from '@/lib/canvas/qr-wizard';

/**
 * Builds what a QR code says from a small form: UPI payment, WhatsApp, contact card, Wi-Fi…
 * `initial` reopens an existing code with its fields filled in.
 */
export function QrWizard({ initial, submitLabel, onDone }: { initial?: string; submitLabel: string; onDone: (value: string, caption: string) => void }) {
  const [start] = useState(() => (initial ? parseQr(initial) : { kind: 'upi' as QrKind, values: {} as QrValues }));
  const [kind, setKind] = useState<QrKind>(start.kind);
  const [values, setValues] = useState<QrValues>(start.values);
  const [tried, setTried] = useState(false);
  const type = qrType(kind);
  const problem = qrProblem(kind, values);
  const set = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }));
  return (
    <div className="cv-form">
      <div className="cv-qr-types" role="radiogroup" aria-label="What the QR code does">
        {QR_TYPES.map((t) => (
          <button key={t.kind} type="button" role="radio" aria-checked={t.kind === kind} className={t.kind === kind ? 'on' : ''} onClick={() => setKind(t.kind)}>
            {t.label}
          </button>
        ))}
      </div>
      <p className="cv-note">{type.hint}</p>
      {type.fields.map((field) =>
        field.options ? (
          <label key={field.key}>
            {field.label}
            <select className="input" value={values[field.key] || field.options[0].key} onChange={(event) => set(field.key, event.target.value)}>
              {field.options.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label key={field.key}>
            <span>
              {field.label} {field.optional ? <small>(optional)</small> : null}
            </span>
            <input
              className="input"
              value={values[field.key] ?? ''}
              placeholder={field.placeholder}
              inputMode={field.input === 'decimal' ? 'decimal' : field.input === 'tel' ? 'tel' : field.input === 'email' ? 'email' : field.input === 'url' ? 'url' : 'text'}
              onChange={(event) => set(field.key, event.target.value)}
            />
          </label>
        ),
      )}
      {tried && problem ? (
        <p className="cv-error" role="alert">
          {problem}
        </p>
      ) : null}
      <button
        type="button"
        className="btn btn-primary btn-sm"
        onClick={() => {
          setTried(true);
          if (!problem) onDone(qrValue(kind, values), qrCaption(kind, values));
        }}>
        {submitLabel}
      </button>
    </div>
  );
}
