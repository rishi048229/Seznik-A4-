import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { dialogs } from '~/lib/dialog';
import billPage from '@/assets/images/print/page-bill.webp';
import testPage from '@/assets/images/print/page-test.webp';
import { usePrinter, usePrinterSettings } from '~/lib/printer';
import { ART, ART_MS, busyScene, posterFor, PRINT_SCENE, titleSize, TOAST_ART, type ArtName, type PosterColor, type PosterScene } from '@/lib/dialog-art';
import { WAIT_TIPS } from '@/lib/wait-tips';
import { PageFeed, WaitTips } from '~/components/PageLoading';
import './dialog.css';
import type {
  AlertRequest,
  DialogRequest,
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

/** The small drawing on a toast: every stroke draws itself once, one after the other. */
function Art({ art, red = false }: { art: ArtName; red?: boolean }) {
  const strokes = ART[art];
  const step = ART_MS / strokes.length;
  return (
    <svg className={`ink-art${red ? ' ink-red' : ''}`} viewBox="0 0 48 48" width={22} height={22} aria-hidden>
      {strokes.map((stroke, i) => (
        <path key={stroke.d} d={stroke.d} className={stroke.accent ? 'ink-mark' : 'ink-line'} style={{ '--len': stroke.len, animationDelay: `${Math.round(60 + i * step)}ms`, animationDuration: `${Math.round(step)}ms` } as CSSProperties} />
      ))}
    </svg>
  );
}

/** What is on the coloured card. The card itself (focus, labels, colour class) is the caller's. */
function Poster({ scene = null, test = false, children }: { scene?: PosterScene | null; test?: boolean; children: ReactNode }) {
  return (
    <>
      {scene ? <PrintScene scene={scene} test={test} /> : null}
      <div className="poster-body">{children}</div>
    </>
  );
}

/** The person's own printer with a real page coming out of its slot. */
function PrintScene({ scene, test }: { scene: PosterScene; test: boolean }) {
  const { device } = usePrinter();
  const { last } = usePrinterSettings();
  const family = (device?.family ?? last?.family) === 'a4-hd' ? 'a4-hd' : 'a4-lite';
  const model = PRINT_SCENE.models[family];
  const width = PRINT_SCENE.printer;
  const height = width / model.aspect;
  const page = Math.round(width * (model.x1 - model.x0));
  const src = test ? testPage : billPage;
  return (
    <div className={`poster-scene poster-${scene}`} style={{ height: PRINT_SCENE.height }} aria-hidden>
      <img src={`/printers/${family}.webp`} alt="" width={width} height={height} style={{ marginTop: PRINT_SCENE.top }} />
      <div className="poster-mouth" style={{ top: PRINT_SCENE.top + height * model.y, width: page + 12 }}>
        <div className="poster-sheet" style={{ width: page, height: Math.round(page * 1.414) }}>
          <img src={src} alt="" />
          {scene === 'printing' ? <img src={src} alt="" /> : null}
        </div>
      </div>
    </div>
  );
}

const cardClass = (color: PosterColor) => `dlg-card poster poster-c-${color}`;

function Words({ title, message, titleId, descId, size }: { title?: string; message?: string; titleId: string; descId: string; size?: number }) {
  return (
    <div className="dlg-head">
      {title ? <h2 id={titleId} className="dlg-title" style={size ? { fontSize: size } : undefined}>{title}</h2> : null}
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
  const { color, scene, test } = posterFor(request);
  return (
    <div
      ref={ref}
      tabIndex={-1}
      className={cardClass(color)}
      role={request.failure ? 'alertdialog' : 'dialog'}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={request.message ? descId : undefined}
    >
      <Poster scene={scene} test={test}>
      <Words title={request.title} message={request.message} titleId={titleId} descId={descId} size={titleSize(request.title)} />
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
      </Poster>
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
      <Words title={request.title} message={request.message} titleId={titleId} descId={descId} />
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
      {request.title || request.message ? <Words title={request.title} message={request.message} titleId={titleId} descId={descId} /> : null}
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
    <form ref={ref as never} tabIndex={-1} className={cardClass('black')} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={request.message ? descId : undefined} onSubmit={submit}>
      <Poster>
      <Words title={request.title} message={request.message} titleId={titleId} descId={descId} size={Math.min(30, titleSize(request.title))} />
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
      </Poster>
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
  const scene = busyScene(shown.message);
  return (
    <div className={`dlg-root dlg-loading${state ? '' : ' dlg-out'}`} role="status" aria-live="polite">
      <div className="dlg-backdrop" />
      <div className={`${cardClass('black')} dlg-busy`}>
        {scene ? null : <PageFeed />}
        <Poster scene={scene}>
        <p className="dlg-title">{shown.message}</p>
        <WaitTips tips={WAIT_TIPS} />
        {shown.cancellable ? (
          <button type="button" className="dlg-btn dlg-quiet" onClick={() => dialogs.cancelLoading(shown.id)}>Cancel</button>
        ) : null}
        </Poster>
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
      <Art key={shown.id} art={TOAST_ART[shown.tone]} red={shown.tone === 'danger' || shown.tone === 'warning'} />
      <span>{shown.message}</span>
      {shown.action ? (
        <button type="button" className="dlg-link" onClick={() => { shown.action?.onPress(); dialogs.dismissToast(shown.id); }}>{shown.action.label}</button>
      ) : null}
      <button type="button" className="dlg-toast-x" aria-label="Dismiss" onClick={() => dialogs.dismissToast(shown.id)}>×</button>
    </div>
  );
}
