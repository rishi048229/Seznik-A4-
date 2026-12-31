import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Morph, ArrowLeft, Bluetooth, ExternalLink, Printer } from '~/components/icons/glyph';
import { Link, useLocation } from 'react-router';

import { A4Preview, type FitCheck } from '~/components/A4Preview';
import { StoryBox } from '~/components/icons/story/StoryIcon';
import { PaperBar } from '~/components/PaperSetup';
import { SendToPhone } from '~/components/SendToPhone';
import { openHtmlInTab, printHtml } from '~/lib/print';
import { addJob } from '~/lib/jobs';
import { emitStorageWrite, onExternalWrite } from '~/lib/storageEvents';
import { usePageChoice } from '~/components/PagePicker';
import { cancelPrint, ensureConnected, printHtmlToPrinter, printerSupport, PrinterError, usePrinter, type PrintOptions } from '~/lib/printer';
import { useThermalNotice } from '~/components/ThermalNotice';
import { sectionOf } from '@/lib/sections';
import type { OfficialHint, OfficialMeta } from '@/lib/printer/thermal-notice';
import { Field, FormJumpBar, FormSection, FormSections } from '~/components/form';
import type { FieldKind } from '@/lib/forms/fields';

/* ---------- Form controls ---------- */

type TextProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  type?: 'text' | 'number' | 'date' | 'tel' | 'email' | 'month' | 'url' | 'password';
  autoComplete?: string;
  multiline?: boolean;
  rows?: number;
  /** Overrides the kind worked out from `type` (gstin, pan, currency, pincode…). */
  kind?: FieldKind;
  required?: boolean;
  error?: string;
  validate?: (value: string) => string | undefined;
  action?: { label: string; onClick: () => void };
  maxLength?: number;
};

/** A labelled text box. It is the shared form Field (components/form) with the kind taken from `type`. */
export function TextField({ label, value, onChange, placeholder, hint, type = 'text', multiline, rows, autoComplete, kind, required, error, validate, action, maxLength }: TextProps) {
  const guessed: FieldKind =
    kind ??
    (multiline ? 'multiline' : type === 'tel' ? 'phone' : type === 'email' ? 'email' : type === 'number' ? 'decimal' : type === 'url' ? 'url' : 'text');
  const htmlType = type === 'date' || type === 'month' || type === 'password' ? type : undefined;
  return (
    <Field
      label={label}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      hint={hint}
      kind={guessed}
      rows={rows}
      autoComplete={autoComplete}
      htmlType={htmlType}
      required={required}
      error={error}
      validate={validate}
      action={action}
      maxLength={maxLength}
    />
  );
}

export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label?: string;
  value: T;
  options: readonly (T | { value: T; label: string })[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="field">
      {label ? <span>{label}</span> : null}
      <div className="segmented" role="group" aria-label={label}>
        {options.map((option) => {
          const item = typeof option === 'object' ? option : { value: option, label: String(option) };
          return (
            <button key={String(item.value)} type="button" aria-pressed={item.value === value} onClick={() => onChange(item.value)}>
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Bigger choices with a hint line (templates, styles, layouts). */
export function ChoiceGrid<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label?: string;
  value: T;
  options: readonly { value: T; label: string; hint?: string; /** A picture above the words. */ icon?: ReactNode }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="field">
      {label ? <span>{label}</span> : null}
      <div className="choice-grid">
        {options.map((option) => (
          <button key={option.value} type="button" className="choice" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
            {option.icon ? <StoryBox className="choice-art">{option.icon}</StoryBox> : null}
            <b>{option.label}</b>
            {option.hint ? <small>{option.hint}</small> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="toggle">
      {label}
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

/** A titled card of fields. It is the shared FormSection, so it shows up in the form's jump bar. */
export function Group({
  title,
  icon,
  children,
  hint,
  badge,
  done,
  optional,
  id,
}: {
  title?: string;
  icon?: ReactNode;
  children: ReactNode;
  hint?: string;
  badge?: string;
  done?: boolean;
  optional?: { addLabel: string; filled: boolean };
  id?: string;
}) {
  return (
    <FormSection title={title} icon={icon} hint={hint} badge={badge} done={done} optional={optional} id={id}>
      {children}
    </FormSection>
  );
}

export function PhotoInput({
  label,
  multiple,
  onPick,
}: {
  label: string;
  multiple?: boolean;
  onPick: (files: File[]) => void;
}) {
  return (
    <label className="btn btn-ghost btn-block" style={{ cursor: 'pointer' }}>
      {label}
      <input
        type="file"
        accept="image/*"
        multiple={multiple}
        hidden
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = '';
          if (files.length) onPick(files);
        }}
      />
    </label>
  );
}

/* ---------- Page layout ---------- */

export function PageHead({
  title,
  caption,
  back = '/workspace',
  right,
  eyebrow,
}: {
  title: string;
  caption?: string;
  back?: string;
  right?: ReactNode;
  /** Small coloured line above the title, like the app's screen eyebrows ("Bill book", "Create"). */
  eyebrow?: string;
}) {
  const section = sectionOf(useLocation().pathname);
  return (
    <div className="page-head fade-in" data-section={section}>
      <Link to={back} className="icon-btn back" aria-label="Back">
        <ArrowLeft size={20} />
      </Link>
      <div className="grow">
        {eyebrow ? <p className="page-eyebrow">{eyebrow}</p> : null}
        <h1 className="title">{title}</h1>
        {caption ? <p className="muted small">{caption}</p> : null}
      </div>
      {right ? <div className="page-head-right">{right}</div> : null}
    </div>
  );
}

/**
 * The standard tool page: form on the left, live A4 preview on the right, Print on top of the preview.
 * Every document page uses this so they all look and behave the same.
 */
export function EditorPage({
  title,
  caption,
  back,
  html,
  fileName,
  kind = 'document',
  children,
  canPrint = true,
  emptyHint,
  whyNot,
  eyebrow,
  official,
  officialMeta,
  printOptions,
  fit,
}: {
  title: string;
  /** Small line above the title (see PageHead). */
  eyebrow?: string;
  caption?: string;
  back?: string;
  /** The full print document (wrapPrintHtml output). */
  html: string;
  /** Used for the PDF name and the jobs list. */
  fileName?: string;
  kind?: string;
  children: ReactNode;
  canPrint?: boolean;
  /** Shown instead of the preview while there is nothing to print yet. */
  emptyHint?: string;
  /** Said under the print buttons while they are off, on pages that keep showing the empty document. */
  whyNot?: string;
  /** Official papers get the "thermal prints fade" notice before printing on Seznik. Agreements and certificates are official by default. */
  official?: OfficialHint;
  officialMeta?: OfficialMeta | null;
  /** Seznik print settings for this page (e.g. tattoo stencil paper: density and paper type). */
  printOptions?: PrintOptions;
  /** Warn under the preview bar when a fixed-size box (a visiting card) cuts its content off. */
  fit?: FitCheck;
}) {
  const name = fileName || title;
  const officialHint = official ?? (kind === 'agreement' ? 'legal' : kind === 'certificate' ? 'certificate' : undefined);
  return (
    <>
      <PageHead title={title} caption={caption} back={back} eyebrow={eyebrow} />
      <div className="editor">
        <FormSections>
          <div className="editor-form fade-in">
            <FormJumpBar />
            {children}
          </div>
        </FormSections>
        <div className="editor-preview fade-in" id="preview">
          <div className="preview-head">
            <span className="preview-dot" aria-hidden />
            <b>Preview</b>
            <span className="caption">What prints is what you see</span>
          </div>
          <PrintBar html={html} name={name} kind={kind} disabled={!canPrint} official={officialHint} officialMeta={officialMeta} printOptions={printOptions} />
          {whyNot && !canPrint ? (
            <p className="small muted" role="status">
              {whyNot}
            </p>
          ) : null}
          {emptyHint && !canPrint ? (
            <div className="card empty">
              <Printer size={34} />
              <p>{emptyHint}</p>
            </div>
          ) : (
            <A4Preview html={html} fit={fit} />
          )}
        </div>
      </div>
      <JumpToPreview />
    </>
  );
}

/**
 * The floating "Preview & print" button of a stacked editor. It goes away once the preview itself is on screen,
 * so it never covers the real Print / Save PDF buttons or the page.
 */
export function JumpToPreview() {
  const [reached, setReached] = useState(false);
  useEffect(() => {
    const preview = document.getElementById('preview');
    if (!preview || typeof IntersectionObserver === 'undefined') return;
    // The button sits above the tab bar on phones and in the corner on wide windows (shell.css).
    const edge = window.innerWidth >= 1000 ? 70 : 140;
    const watch = new IntersectionObserver(([entry]) => setReached(entry.isIntersecting), { rootMargin: `0px 0px -${edge}px 0px` });
    watch.observe(preview);
    return () => watch.disconnect();
  }, []);
  return (
    <a href="#preview" className={`btn btn-primary jump-preview${reached ? ' is-reached' : ''}`} aria-hidden={reached || undefined} tabIndex={reached ? -1 : undefined}>
      <Printer size={18} /> Preview & print
    </a>
  );
}

/**
 * Printing straight to the Seznik printer (Web Serial on computers, Web Bluetooth on Android Chrome),
 * connecting first (browser chooser) if needed. PrintBar uses it, and so do the assistant's bill cards.
 */
export function useDirectPrint() {
  const printer = usePrinter();
  const support = printerSupport();
  const busy = printer.status === 'connecting' || printer.status === 'printing';

  /** Prints `html`; `say` gets the words to show (Printed, or why not). */
  async function printDirect(html: string, name: string, kind: string, say: (message: string) => void, onPrint?: () => void, options?: PrintOptions) {
    if (!support.any) {
      say(support.platform === 'ios' ? 'This browser can’t reach the printer. Use Other printer or Save PDF.' : 'Open this site in Chrome or Edge to print directly');
      return;
    }
    try {
      await ensureConnected();
      addJob({ title: name, kind, html });
      onPrint?.();
      await printHtmlToPrinter(html, options);
      say('Printed');
    } catch (error) {
      if (error instanceof PrinterError && error.code === 'cancelled') return;
      say(error instanceof Error ? error.message : 'Could not print');
    }
  }

  return { printer, support, busy, printDirect };
}

export function PrintBar({
  html: whole,
  name,
  kind,
  disabled: blocked,
  onPrint,
  official,
  officialMeta,
  printOptions,
  onOtherPrinter,
  onOpen,
}: {
  html: string;
  name: string;
  kind: string;
  disabled?: boolean;
  onPrint?: () => void;
  /** Official papers get the thermal-paper notice before printing on Seznik (see components/ThermalNotice). */
  official?: OfficialHint;
  officialMeta?: OfficialMeta | null;
  printOptions?: PrintOptions;
  /** The original file's own print and open, used while every page is chosen (a PDF is sharper than pictures of it). */
  onOtherPrinter?: () => void;
  onOpen?: () => void;
}) {
  const [toast, setToast] = useToast();
  const [copies, setCopies] = useState(1);
  const pages = usePageChoice(whole);
  const html = pages.html;
  const disabled = blocked || pages.none;
  const { printer, support, busy, printDirect: print } = useDirectPrint();

  /** Straight to the Seznik printer: connects first (browser chooser) if needed. */
  const notice = useThermalNotice();
  /** The notice (official papers, or the very first print) comes before connecting and printing. */
  const askFirst = () => notice.ask(official, officialMeta);
  const printDirect = async () => {
    if (!(await askFirst())) return;
    await print(html, name, kind, setToast, onPrint, { copies, ...printOptions });
  };

  const progress = printer.progress;
  const label =
    printer.status === 'connecting'
      ? 'Connecting…'
      : printer.status === 'printing'
        ? progress?.phase === 'waiting'
          ? 'Waiting for a sheet…'
          : progress && progress.pages > 1
            ? `Printing ${progress.page}/${progress.pages}…`
            : 'Printing…'
        : printer.status === 'connected'
          ? `Print on ${printer.device?.modelLabel ?? 'Seznik'}`
          : 'Print on Seznik';

  return (
    <div className="preview-bar">
      <button className="btn btn-primary print-direct" disabled={disabled || busy} onClick={printDirect} title={support.any ? 'Print straight to your Seznik printer' : 'Needs Chrome or Edge'}>
        <Morph when={printer.status === 'connected' || busy} on={Printer} off={Bluetooth} size={18} /> {label}
        {printer.status === 'printing' && progress ? <span className="print-progress" style={{ width: `${Math.round(progress.fraction * 100)}%` }} /> : null}
      </button>
      {printer.status === 'printing' ? (
        <button className="btn btn-ghost btn-sm" onClick={() => cancelPrint()}>
          Stop
        </button>
      ) : null}
      <button
        className="btn btn-ghost"
        disabled={disabled}
        title="Any printer on this computer, through the browser's print dialog"
        onClick={() => {
          addJob({ title: name, kind, html });
          onPrint?.();
          if (onOtherPrinter && html === whole) onOtherPrinter();
          else printHtml(html, name);
        }}>
        <Printer size={18} /> Other printer
      </button>
      <button
        className="btn btn-ghost"
        disabled={disabled}
        title="Choose “Save as PDF” as the printer"
        onClick={() => {
          addJob({ title: name, kind, html });
          onPrint?.();
          printHtml(html, name);
          setToast('Pick “Save as PDF” in the printer list');
        }}>
        Save PDF
      </button>
      <SendToPhone html={html} name={name} disabled={disabled} before={askFirst} />
      <span className="spacer" />
      <button className="btn btn-ghost btn-sm" disabled={disabled} onClick={() => (onOpen && html === whole ? onOpen() : openHtmlInTab(html))} title="Open in a new tab">
        <ExternalLink size={16} /> Open in tab
      </button>
      <PaperBar pages={pages} options={printOptions} copies={printOptions?.copies === undefined ? copies : undefined} onCopies={setCopies} />
      {toast}
      {notice.element}
    </div>
  );
}

export function useToast(): [ReactNode, (message: string) => void] {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), Math.max(2600, message.length * 70));
    return () => clearTimeout(timer);
  }, [message]);
  return [message ? <div className="toast" role="status">{message}</div> : null, setMessage];
}

/** useState that survives reloads, for forms people come back to (business details, resume, biodata). */
export function useStoredState<T>(key: string, initial: T): [T, (value: T | ((previous: T) => T)) => void] {
  const storageKey = `a4.${key}`;
  const [value, setValue] = useState<T>(() => readStored(storageKey, initial));
  /** True right after a value arrived from another tab or from cloud sync: it must not be saved back. */
  const adopted = useRef(false);
  const initialRef = useRef(initial);
  useEffect(
    () =>
      onExternalWrite((changed) => {
        if (changed !== storageKey) return;
        const next = readStored(storageKey, initialRef.current);
        adopted.current = true;
        setValue(next);
      }),
    [storageKey]
  );
  useEffect(() => {
    if (adopted.current) {
      adopted.current = false;
      return;
    }
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(value));
      } catch {
        return; // Full or blocked storage: the form still works for this visit.
      }
      emitStorageWrite(storageKey);
    }, 300);
    return () => clearTimeout(timer);
  }, [storageKey, value]);
  return [value, setValue];
}

function readStored<T>(storageKey: string, initial: T): T {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return initial;
    const parsed = JSON.parse(saved) as T;
    const isPlainObject = typeof initial === 'object' && initial !== null && !Array.isArray(initial);
    return isPlainObject ? { ...initial, ...parsed } : parsed;
  } catch {
    return initial;
  }
}
