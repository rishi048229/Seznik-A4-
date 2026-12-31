/**
 * Form pieces for the sign-in sheet: underlined fields with a pen-stroke focus line, a password field with
 * show/hide, the strength meter, the 6-digit code boxes, the primary button (a signature is written across
 * it while busy), ghost buttons and links. They only render; the pages own the values and the auth logic.
 */
import { useEffect, useId, useRef, useState, type ClipboardEvent, type HTMLInputTypeAttribute, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';

import { EyeIcon, WarnIcon } from './parts';

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: HTMLInputTypeAttribute;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: 'text' | 'email' | 'numeric' | 'tel';
  hint?: string;
  /** Shown in red under the field; the field turns red too. */
  error?: string | null;
  /** Inside the line, before the input (e.g. +91). */
  prefix?: ReactNode;
  autoFocus?: boolean;
  maxLength?: number;
};

function FieldShell({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string | null; children: ReactNode }) {
  return (
    <div className="as-field" data-invalid={error ? 'true' : undefined}>
      <label className="as-label" htmlFor={id}>
        {label}
      </label>
      {children}
      <div className="as-field-note" aria-live="polite">
        <AnimatePresence initial={false} mode="wait">
          {error ? (
            <motion.p key={`e-${error}`} id={`${id}-note`} className="as-err" initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <WarnIcon /> {error}
            </motion.p>
          ) : hint ? (
            <motion.p key="hint" id={`${id}-note`} className="as-hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              {hint}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function SceneField({ label, value, onChange, type = 'text', placeholder, autoComplete, inputMode, hint, error, prefix, autoFocus, maxLength }: FieldProps) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <div className="as-input-row">
        {prefix ? <span className="as-prefix">{prefix}</span> : null}
        <input
          id={id}
          className="as-input"
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          maxLength={maxLength}
          autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-note` : undefined}
        />
        <span className="as-line" aria-hidden="true" />
      </div>
    </FieldShell>
  );
}

export function PasswordField({ label, value, onChange, placeholder, autoComplete, hint, error }: Omit<FieldProps, 'type' | 'inputMode' | 'prefix'>) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <div className="as-input-row">
        <input
          id={id}
          className="as-input"
          type={show ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-note` : undefined}
        />
        <button type="button" className="as-eye" onClick={() => setShow((s) => !s)} aria-pressed={show} aria-label={show ? 'Hide password' : 'Show password'}>
          <EyeIcon off={show} />
        </button>
        <span className="as-line" aria-hidden="true" />
      </div>
    </FieldShell>
  );
}

/** Four bars under a new password. Only a guide: the rules come from passwordProblem(). */
export function StrengthMeter({ password }: { password: string }) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;
  if (password.length < 8) score = Math.min(score, 1);
  const label = password ? ['Too short', 'Weak', 'Okay', 'Good', 'Strong'][score] : '';
  return (
    <div className="as-strength" aria-hidden={!password}>
      <div className="as-bars">
        {[0, 1, 2, 3].map((b) => (
          <i key={b} data-on={score > b ? 'true' : undefined} data-level={score} />
        ))}
      </div>
      <span>{label}</span>
    </div>
  );
}

/** Six boxes for a one-time code; typing, pasting and backspace move between them. */
export function CodeBoxes({ label = '6-digit code', value, onChange, error, disabled, autoFocus = true }: { label?: string; value: string; onChange: (value: string) => void; error?: string | null; disabled?: boolean; autoFocus?: boolean }) {
  const id = useId();
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const focusAt = (i: number) => refs.current[Math.max(0, Math.min(5, i))]?.focus();

  // Ready to type on arrival, and again after a code was refused (the boxes are off while it is being checked).
  useEffect(() => {
    if (autoFocus && !disabled) refs.current[0]?.focus();
  }, [autoFocus, disabled]);

  const onType = (i: number, raw: string) => {
    const digits = raw.replace(/\D/g, '');
    if (!digits) return;
    const arr = value.split('');
    let at = Math.min(i, arr.length);
    for (const d of digits) {
      if (at > 5) break;
      arr[at] = d;
      at += 1;
    }
    onChange(arr.join('').slice(0, 6));
    focusAt(at);
  };

  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const arr = value.split('');
      if (arr[i] !== undefined) {
        arr.splice(i, 1);
        onChange(arr.join(''));
      } else if (i > 0) {
        arr.splice(i - 1, 1);
        onChange(arr.join(''));
        focusAt(i - 1);
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusAt(i - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusAt(i + 1);
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!digits) return;
    e.preventDefault();
    onChange(digits);
    focusAt(digits.length);
  };

  return (
    <div className="as-field as-field-code" data-invalid={error ? 'true' : undefined}>
      <span className="as-label" id={`${id}-label`}>
        {label}
      </span>
      <div className="as-otp" role="group" aria-labelledby={`${id}-label`}>
        {Array.from({ length: 6 }, (_, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className="as-otp-box"
            inputMode="numeric"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            maxLength={6}
            value={value[i] ?? ''}
            data-filled={value[i] ? 'true' : 'false'}
            aria-label={`Digit ${i + 1} of 6`}
            aria-invalid={error ? true : undefined}
            disabled={disabled}
            onChange={(e) => onType(i, e.target.value)}
            onKeyDown={(e) => onKey(i, e)}
            onPaste={onPaste}
            onFocus={(e) => e.target.select()}
          />
        ))}
      </div>
      {error ? (
        <p className="as-err" role="alert">
          <WarnIcon /> {error}
        </p>
      ) : null}
    </div>
  );
}

/** The page-level error (from the server): read out, and the scene stamps REJECTED. */
export function SceneError({ message }: { message: string | null }) {
  return (
    <div className="as-form-error" aria-live="assertive">
      <AnimatePresence initial={false}>
        {message ? (
          <motion.p key={message} className="as-err as-err-block" role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <WarnIcon /> {message}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function SceneNote({ children }: { children: ReactNode }) {
  return <p className="as-note">{children}</p>;
}

export function SceneButton({ busy, disabled, children, onClick, type = 'submit' }: { busy?: boolean; disabled?: boolean; children: ReactNode; onClick?: () => void; type?: 'submit' | 'button' }) {
  return (
    <button type={type} className="as-btn" data-loading={busy ? 'true' : undefined} disabled={busy || disabled} aria-busy={busy || undefined} onClick={onClick}>
      <span className="as-btn-label">{children}</span>
    </button>
  );
}

export function GhostButton({ children, onClick, disabled, to }: { children: ReactNode; onClick?: () => void; disabled?: boolean; to?: string }) {
  if (to) {
    return (
      <Link to={to} className="as-btn-ghost">
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className="as-btn-ghost" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function SceneLink({ children, onClick, to, disabled }: { children: ReactNode; onClick?: () => void; to?: string; disabled?: boolean }) {
  if (to) {
    return (
      <Link to={to} className="as-link">
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className="as-link" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function OrDivider() {
  return (
    <div className="as-or">
      <span>or</span>
    </div>
  );
}

export function SceneFoot({ children }: { children: ReactNode }) {
  return <p className="as-foot">{children}</p>;
}
