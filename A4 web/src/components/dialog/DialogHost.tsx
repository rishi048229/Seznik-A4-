import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { dialogs } from '~/lib/dialog';
import type {
  AlertRequest,
  DialogRequest,
  DialogTone,
  LoadingState,
  PromptRequest,
  SheetRequest,
  ToastItem,
} from '@/lib/dialog-types';

const EXIT_MS = 140;

/** Mounted once in Layout. Draws whatever the shared dialog engine says is current. */
export function DialogHost() {
  const snapshot = useSyncExternalStore(dialogs.subscribe, dialogs.getSnapshot, dialogs.getSnapshot);
  useEffect(() => dialogs.attachHost(), []);
  // Dev only: lets the browser console and the screenshot scripts call the same engine instance.
  if (import.meta.env.DEV) (window as unknown as { __dialogs?: typeof dialogs }).__dialogs = dialogs;
  if (typeof document === 'undefined') return null;
  return createPortal(
    <>
      <DialogLayer request={snapshot.dialog} />
      <LoadingLayer state={snapshot.loading} />
      <ToastLayer toast={snapshot.toast} />
    </>,
    document.body
  );
}

// ---- the layer keeps the last dialog on screen while it fades out -------------------------

function DialogLayer({ request }: { request: DialogRequest | null }) {
  const [shown, setShown] = useState<DialogRequest | null>(request);
  if (request && request !== shown) setShown(request);
  useEffect(() => {
    if (request) return;
    const t = window.setTimeout(() => setShown(null), EXIT_MS);
    return () => window.clearTimeout(t);
  }, [request]);

  const open = request !== null;
  const returnFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
      returnFocus.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!shown) return null;
  const asSheet = shown.kind === 'sheet' || (shown.kind === 'alert' && shown.layout === 'list');
  return (
    <div className={`dlg-root${open ? '' : ' dlg-out'}${asSheet ? ' dlg-sheet-root' : ''}`}>
      <div className="dlg-backdrop" onClick={() => request?.cancelable && dialogs.resolve(request.id, { type: 'dismiss' })} />
      {shown.kind === 'alert' && shown.layout !== 'list' ? <AlertCard key={shown.id} request={shown} live={open} /> : null}
      {shown.kind === 'alert' && shown.layout === 'list' ? <AlertAsSheet key={shown.id} request={shown} live={open} /> : null}
      {shown.kind === 'sheet' ? <SheetCard key={shown.id} request={shown} live={open} /> : null}
      {shown.kind === 'prompt' ? <PromptCard key={shown.id} request={shown} live={open} /> : null}
    </div>
  );
}

/** Esc closes, Tab stays inside the card, focus starts on the first thing to answer. */
function useCard(live: boolean, id: number, cancelable: boolean, initialSelector: string) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const card = ref.current;
    if (!card || !live) return;
    const target = card.querySelector<HTMLElement>(initialSelector) ?? card;
    target.focus({ preventScroll: true });
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && cancelable) {
        e.preventDefault();
        e.stopPropagation();
        dialogs.resolve(id, { type: 'dismiss' });
      }
      if (e.key !== 'Tab' || !card) return;
      const items = [...card.querySelectorAll<HTMLElement>('button:not([disabled]), input, textarea, [tabindex="0"]')];
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [live, id, cancelable, initialSelector]);
  return ref;
}

function Head({ title, message, tone, failure, titleId, descId }: { title?: string; message?: string; tone: DialogTone; failure?: boolean; titleId: string; descId: string }) {
  return (
    <div className="dlg-head">
      <ToneIcon tone={failure ? 'danger' : tone} />
      {title ? <h2 id={titleId} className="dlg-title">{title}</h2> : null}
      {message ? <p id={descId} className="dlg-message">{message}</p> : null}
    </div>
  );
}

function AlertCard({ request, live }: { request: AlertRequest; live: boolean }) {
  const titleId = useId();
  const descId = useId();
  const [showDetails, setShowDetails] = useState(false);
  const ref = useCard(live, request.id, request.cancelable, '[data-primary]');
  const primary = request.buttons.find((b) => b.emphasis === 'primary') ?? request.buttons[0];
  return (
    <div
      ref={ref}
      tabIndex={-1}
      className="dlg-card"
      role={request.failure ? 'alertdialog' : 'dialog'}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={request.message ? descId : undefined}
    >
      <Head title={request.title} message={request.message} tone={request.tone} failure={request.failure} titleId={titleId} descId={descId} />
      {request.details ? (
        <div className="dlg-details">
          <button type="button" className="dlg-link" onClick={() => setShowDetails((v) => !v)} aria-expanded={showDetails}>
            {showDetails ? 'Hide details' : 'Show details'}
          </button>
          {showDetails ? <pre>{request.details}</pre> : null}
        </div>
      ) : null}
      <div className={`dlg-actions ${request.layout === 'row' ? 'dlg-row' : 'dlg-stack'}`}>
        {request.buttons.map((b) => (
          <button
            key={b.index}
            type="button"
            data-primary={b === primary ? '' : undefined}
            className={`dlg-btn dlg-${b.emphasis}${b.style === 'destructive' ? ' dlg-danger' : ''}`}
            onClick={() => dialogs.resolve(request.id, { type: 'button', index: b.index })}
          >
            {b.text}
          </button>
        ))}
      </div>
    </div>
  );
}

function AlertAsSheet({ request, live }: { request: AlertRequest; live: boolean }) {
  const titleId = useId();
  const descId = useId();
  const ref = useCard(live, request.id, request.cancelable, 'button');
  const cancel = request.buttons.find((b) => b.style === 'cancel');
  const actions = request.buttons.filter((b) => b !== cancel);
  return (
    <div ref={ref} tabIndex={-1} className="dlg-card dlg-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={request.message ? descId : undefined}>
      <Head title={request.title} message={request.message} tone={request.tone} titleId={titleId} descId={descId} />
      <div className="dlg-list">
        {actions.map((b) => (
          <button key={b.index} type="button" className={`dlg-row-btn${b.style === 'destructive' ? ' dlg-danger-text' : ''}`} onClick={() => dialogs.resolve(request.id, { type: 'button', index: b.index })}>
            {b.text}
          </button>
        ))}
      </div>
      {cancel ? (
        <button type="button" className="dlg-btn dlg-quiet dlg-full" onClick={() => dialogs.resolve(request.id, { type: 'button', index: cancel.index })}>
          {cancel.text}
        </button>
      ) : null}
    </div>
  );
}

function SheetCard({ request, live }: { request: SheetRequest; live: boolean }) {
  const titleId = useId();
  const descId = useId();
  const ref = useCard(live, request.id, true, 'button');
  const grid = request.columns > 1;
  return (
    <div ref={ref} tabIndex={-1} className="dlg-card dlg-sheet" role="dialog" aria-modal="true" aria-labelledby={request.title ? titleId : undefined} aria-describedby={request.message ? descId : undefined}>
      {request.title || request.message ? <Head title={request.title} message={request.message} tone="question" titleId={titleId} descId={descId} /> : null}
      <div className={grid ? 'dlg-grid' : 'dlg-list'} style={grid ? { gridTemplateColumns: `repeat(${Math.min(request.columns, 6)}, minmax(0, 1fr))` } : undefined}>
        {request.choices.map((c) => (
          <button
            key={c.index}
            type="button"
            className={`${grid ? 'dlg-chip' : 'dlg-row-btn'}${c.destructive ? ' dlg-danger-text' : ''}`}
            onClick={() => dialogs.resolve(request.id, { type: 'choice', index: c.index })}
            aria-label={grid ? c.label : undefined}
          >
            {glyph(c.icon) || (!grid && request.choices.some((o) => glyph(o.icon))) ? <span className="dlg-glyph" aria-hidden>{glyph(c.icon) ?? ''}</span> : null}
            {grid ? null : (
              <span className="dlg-choice-text">
                {c.label}
                {c.hint ? <small>{c.hint}</small> : null}
              </span>
            )}
          </button>
        ))}
      </div>
      <button type="button" className="dlg-btn dlg-quiet dlg-full" onClick={() => dialogs.resolve(request.id, { type: 'dismiss' })}>
        {request.cancelLabel}
      </button>
    </div>
  );
}

/** Ionicons names (phone only) are skipped; emoji and short text show. */
function glyph(icon?: string): string | null {
  if (!icon) return null;
  return /^[a-z0-9-]+$/.test(icon) ? null : icon;
}

function PromptCard({ request, live }: { request: PromptRequest; live: boolean }) {
  const titleId = useId();
  const descId = useId();
  const [value, setValue] = useState(request.initialValue);
  const [error, setError] = useState<string | null>(null);
  const ref = useCard(live, request.id, true, 'input, textarea');

  function submit(e: FormEvent) {
    e.preventDefault();
    const problem = request.validate?.(value);
    if (problem) {
      setError(problem);
      return;
    }
    dialogs.resolve(request.id, { type: 'text', value });
  }
  const type = request.secure ? 'password' : request.keyboardType === 'email-address' ? 'email' : request.keyboardType === 'url' ? 'url' : request.keyboardType === 'phone-pad' ? 'tel' : 'text';
  const inputMode = request.keyboardType === 'number-pad' ? 'numeric' : request.keyboardType === 'decimal-pad' ? 'decimal' : undefined;
  return (
    <form ref={ref as never} tabIndex={-1} className="dlg-card" role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={request.message ? descId : undefined} onSubmit={submit}>
      <Head title={request.title} message={request.message} tone="question" titleId={titleId} descId={descId} />
      {request.multiline ? (
        <textarea className="input dlg-input" rows={4} value={value} maxLength={request.maxLength} placeholder={request.placeholder} aria-invalid={error ? true : undefined} onChange={(e) => { setValue(e.target.value); setError(null); }} />
      ) : (
        <input className="input dlg-input" type={type} inputMode={inputMode} value={value} maxLength={request.maxLength} placeholder={request.placeholder} aria-invalid={error ? true : undefined} onChange={(e) => { setValue(e.target.value); setError(null); }} />
      )}
      {error ? <p className="dlg-error" role="alert">{error}</p> : null}
      <div className="dlg-actions dlg-row">
        <button type="button" className="dlg-btn dlg-secondary" onClick={() => dialogs.resolve(request.id, { type: 'dismiss' })}>{request.cancelLabel}</button>
        <button type="submit" className="dlg-btn dlg-primary">{request.confirmLabel}</button>
      </div>
    </form>
  );
}

// ---- loading and toasts ---------------------------------------------------------------------

function LoadingLayer({ state }: { state: LoadingState | null }) {
  const [shown, setShown] = useState(state);
  if (state && state !== shown) setShown(state);
  useEffect(() => {
    if (state) return;
    const t = window.setTimeout(() => setShown(null), EXIT_MS);
    return () => window.clearTimeout(t);
  }, [state]);
  if (!shown) return null;
  return (
    <div className={`dlg-root dlg-loading${state ? '' : ' dlg-out'}`} role="status" aria-live="polite">
      <div className="dlg-backdrop" />
      <div className="dlg-card dlg-busy">
        <span className="dlg-spinner" aria-hidden />
        <p className="dlg-message">{shown.message}</p>
        {shown.cancellable ? (
          <button type="button" className="dlg-btn dlg-quiet" onClick={() => dialogs.cancelLoading(shown.id)}>Cancel</button>
        ) : null}
      </div>
    </div>
  );
}

function ToastLayer({ toast }: { toast: ToastItem | null }) {
  const [shown, setShown] = useState(toast);
  if (toast && toast !== shown) setShown(toast);
  useEffect(() => {
    if (toast) return;
    const t = window.setTimeout(() => setShown(null), EXIT_MS);
    return () => window.clearTimeout(t);
  }, [toast]);
  if (!shown) return null;
  return (
    <div className={`dlg-toast dlg-tone-${shown.tone}${toast ? '' : ' dlg-out'}`} role="status" aria-live="polite">
      <ToneIcon tone={shown.tone} small />
      <span>{shown.message}</span>
      {shown.action ? (
        <button type="button" className="dlg-link" onClick={() => { shown.action?.onPress(); dialogs.dismissToast(shown.id); }}>{shown.action.label}</button>
      ) : null}
      <button type="button" className="dlg-toast-x" aria-label="Dismiss" onClick={() => dialogs.dismissToast(shown.id)}>×</button>
    </div>
  );
}

const PATHS: Record<DialogTone, ReactNode> = {
  info: <path d="M12 11v5m0-8.5v.01" />,
  question: <path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8m0 2.5v.01" />,
  success: <path d="m7.5 12.5 3 3 6-6.5" />,
  warning: <path d="M12 8v5m0 3v.01" />,
  danger: <path d="M12 8v5m0 3v.01" />,
};

function ToneIcon({ tone, small }: { tone: DialogTone; small?: boolean }) {
  return (
    <span className={`dlg-icon dlg-tone-${tone}${small ? ' dlg-icon-sm' : ''}`} aria-hidden>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {tone === 'warning' || tone === 'danger' ? <path d="M12 3.5 2.8 19.5h18.4L12 3.5Z" strokeWidth="1.8" /> : <circle cx="12" cy="12" r="9" strokeWidth="1.8" />}
        {PATHS[tone]}
      </svg>
    </span>
  );
}
