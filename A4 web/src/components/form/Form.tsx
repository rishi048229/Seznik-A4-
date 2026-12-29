import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Morph, ArrowDown, ArrowUp, Check, ChevronUp, Copy, Plus, Trash2, X } from '~/components/icons/glyph';

import { type FieldKind, KINDS, fieldError } from '@/lib/forms/fields';
import { confirm } from '~/lib/dialog';

import { SectionStore, SectionStoreContext, slug, useSectionStore, useSections } from './registry';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/* ---------- Provider + jump bar ---------- */

/** Wrap a form: sections inside it show up in the jump bar. EditorPage does this for you. */
export function FormSections({ children }: { children: ReactNode }) {
  const [store] = useState(() => new SectionStore());
  return <SectionStoreContext value={store}>{children}</SectionStoreContext>;
}

/**
 * Chips for every titled section; a click scrolls to it. Shows only for forms with 3+ sections.
 * Sticks under the top bar on a solid backing, so the form never shows through it. When the chips do not fit, they
 * scroll sideways and fade out at the side that has more.
 */
export function FormJumpBar() {
  const store = useSectionStore();
  const sections = useSections(store);
  const bar = useRef<HTMLElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const [more, setMore] = useState({ left: false, right: false });
  const shown = sections.length >= 3;

  // Stuck: the bar sits exactly at its sticky line, so its top edge is outside a viewport cut 1px below that line.
  useEffect(() => {
    const nav = bar.current;
    if (!shown || !nav || typeof IntersectionObserver === 'undefined') return;
    const line = Number.parseFloat(getComputedStyle(nav).top) || 0;
    const watch = new IntersectionObserver(([entry]) => setStuck(entry.intersectionRatio < 1 && entry.boundingClientRect.top <= line + 1), {
      rootMargin: `-${line + 1}px 0px 0px 0px`,
      threshold: [0, 1],
    });
    watch.observe(nav);
    return () => watch.disconnect();
  }, [shown]);

  useEffect(() => {
    const row = chips.current;
    if (!shown || !row || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const left = row.scrollLeft > 4;
      const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 4;
      setMore((was) => (was.left === left && was.right === right ? was : { left, right }));
    };
    const size = new ResizeObserver(measure);
    size.observe(row);
    for (const chip of row.children) size.observe(chip);
    row.addEventListener('scroll', measure, { passive: true });
    return () => {
      size.disconnect();
      row.removeEventListener('scroll', measure);
    };
  }, [shown, sections.length]);

  if (!shown) return null;
  return (
    <nav ref={bar} className="form-jump" aria-label="Jump to a part of the form" data-stuck={stuck || undefined}>
      <div className="form-jump-pill">
        <div ref={chips} className="form-jump-row" data-more-left={more.left || undefined} data-more-right={more.right || undefined}>
          {sections.map((section, index) => (
            <button
              key={section.id}
              type="button"
              className="form-jump-chip"
              data-done={section.done || undefined}
              onClick={(event) => {
                const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                const behavior = reduce ? 'auto' : 'smooth';
                const row = chips.current;
                const chip = event.currentTarget;
                row?.scrollTo({ left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior });
                section.el?.scrollIntoView({ behavior, block: 'start' });
                section.el?.querySelector<HTMLElement>('input, textarea, select, button')?.focus({ preventScroll: true });
              }}>
              <span className="form-jump-dot" aria-hidden>
                {section.done ? <Check size={12} strokeWidth={3} /> : index + 1}
              </span>
              {section.title}
              {section.done ? <span className="sr-only">, filled</span> : null}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}

/* ---------- Section ---------- */

type SectionProps = {
  title?: string;
  /** Defaults to a slug of the title. */
  id?: string;
  hint?: string;
  icon?: ReactNode;
  /** e.g. "3 of 5" or a total, at the right of the title. */
  badge?: string;
  /** Ticks this section in the jump bar. */
  done?: boolean;
  /** Optional part: closed, it is a single "Add …" button; it starts open when `filled`. */
  optional?: { addLabel: string; filled: boolean };
  /** Leave out of the jump bar (small helper groups). */
  noJump?: boolean;
  children: ReactNode;
};

/** A titled card grouping related fields. Optional sections fold behind an "Add …" button. */
export function FormSection({ title, id, hint, icon, badge, done, optional, noJump, children }: SectionProps) {
  const store = useSectionStore();
  const ref = useRef<HTMLElement>(null);
  const [chosen, setChosen] = useState<boolean | null>(null);
  const open = optional ? (chosen ?? optional.filled) : true;
  const sectionId = id ?? (title ? `sec-${slug(title)}` : undefined);
  const headingId = useId();

  useEffect(() => {
    if (!store || !sectionId || !title || noJump || (optional && !open)) return;
    store.set({ id: sectionId, title, done: Boolean(done), el: ref.current });
    return () => store.remove(sectionId);
  }, [store, sectionId, title, done, noJump, optional, open]);

  if (optional && !open) {
    return (
      <button type="button" className="form-add" onClick={() => setChosen(true)}>
        <span className="form-add-icon" aria-hidden>
          <Plus size={18} />
        </span>
        <span className="form-add-text">
          <b>{optional.addLabel}</b>
          {hint ? <small>{hint}</small> : null}
        </span>
      </button>
    );
  }

  return (
    <section ref={ref} id={sectionId} className="card group form-section fade-in" aria-labelledby={title ? headingId : undefined}>
      {title ? (
        <div className="form-section-head">
          {icon ? (
            <StoryBox className="form-section-icon" aria-hidden>
              {icon}
            </StoryBox>
          ) : null}
          <div className="grow">
            <h3 className="group-title" id={headingId}>
              {title}
            </h3>
            {hint ? <p className="form-section-hint">{hint}</p> : null}
          </div>
          {badge ? <span className="form-badge">{badge}</span> : null}
          {optional ? (
            <button type="button" className="icon-btn form-hide" aria-label={`Hide ${title} (what you typed is kept)`} onClick={() => setChosen(false)}>
              <ChevronUp size={18} />
            </button>
          ) : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/* ---------- Field ---------- */

export type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  kind?: FieldKind;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  /** An error decided by the page; shown straight away. */
  error?: string;
  validate?: (value: string) => string | undefined;
  /** A small button at the right of the label, e.g. "Today". */
  action?: { label: string; onClick: () => void };
  rows?: number;
  maxLength?: number;
  autoComplete?: string;
  /** Plain HTML type for the few non-text inputs (date, month, password). */
  htmlType?: 'date' | 'month' | 'password' | 'time';
  className?: string;
};

/**
 * The one text field: label above, required mark, example placeholder, the right keyboard on
 * phones, and a plain message (read out by screen readers) when the value is wrong. Checks run
 * when the person leaves the field, never while they type.
 */
export function Field({ label, value, onChange, kind = 'text', required, placeholder, hint, error, validate, action, rows, maxLength, autoComplete, htmlType, className }: FieldProps) {
  const spec = KINDS[kind];
  const [touched, setTouched] = useState(false);
  const inputId = useId();
  const messageId = useId();
  const shown = error ?? (touched ? fieldError(kind, value ?? '', { required, label, validate }) : undefined);
  const describedBy = shown || hint ? messageId : undefined;
  const common = {
    id: inputId,
    className: 'input',
    value: value ?? '',
    placeholder: placeholder ?? spec.example,
    required,
    maxLength: maxLength ?? spec.maxLength,
    'aria-invalid': shown ? true : undefined,
    'aria-describedby': describedBy,
    onBlur: () => setTouched(true),
  } as const;

  return (
    <div className={`field form-field${shown ? ' has-error' : ''}${className ? ` ${className}` : ''}`}>
      <div className="form-label-row">
        <label htmlFor={inputId}>
          {label}
          {required ? (
            <span className="form-required" aria-hidden>
              {' '}
              *
            </span>
          ) : null}
        </label>
        {action ? (
          <button type="button" className="form-action" onClick={action.onClick}>
            {action.label}
          </button>
        ) : null}
      </div>
      {kind === 'multiline' ? (
        <textarea {...common} rows={rows ?? 4} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <div className="form-input-wrap">
          {spec.prefix ? (
            <span className="form-affix" aria-hidden>
              {spec.prefix}
            </span>
          ) : null}
          <input
            {...common}
            type={htmlType ?? spec.htmlType}
            inputMode={htmlType ? undefined : spec.inputMode}
            autoComplete={autoComplete ?? spec.autoComplete}
            autoCapitalize={spec.capitalize === 'characters' ? 'characters' : spec.capitalize === 'none' ? 'off' : spec.capitalize}
            spellCheck={kind === 'text' ? undefined : false}
            onChange={(event) => onChange(spec.clean ? spec.clean(event.target.value) : event.target.value)}
          />
          {spec.suffix ? (
            <span className="form-affix form-suffix" aria-hidden>
              {spec.suffix}
            </span>
          ) : null}
        </div>
      )}
      {shown ? (
        <p className="form-error" id={messageId} role="alert">
          {shown}
        </p>
      ) : hint ? (
        <p className="form-hint" id={messageId}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Two or three fields side by side (stacks on phones). */
export function FieldRow({ children, three }: { children: ReactNode; three?: boolean }) {
  return <div className={three ? 'row-3' : 'row'}>{children}</div>;
}

/* ---------- Repeating rows ---------- */

export function moveItem<T>(items: T[], index: number, by: -1 | 1): T[] {
  const to = index + by;
  if (to < 0 || to >= items.length) return items;
  const next = items.slice();
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

/** Items, earnings, jobs…: each row gets move up/down, duplicate and remove; one Add button below. */
export function RepeatRows<T>({
  items,
  onChange,
  renderRow,
  keyOf,
  make,
  addLabel,
  noun,
  max = 50,
  min = 0,
  duplicate,
  compact,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  renderRow: (item: T, index: number, update: (patch: Partial<T>) => void) => ReactNode;
  keyOf: (item: T, index: number) => string;
  make: () => T;
  addLabel: string;
  noun: string;
  max?: number;
  min?: number;
  duplicate?: (item: T) => T;
  compact?: boolean;
}) {
  const update = (index: number, patch: Partial<T>) => onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  return (
    <div className="repeat">
      {items.map((item, index) => (
        <div key={keyOf(item, index)} className={`repeat-row${compact ? ' compact' : ''}`}>
          <div className="repeat-body">{renderRow(item, index, (patch) => update(index, patch))}</div>
          <div className="repeat-tools">
            {!compact ? (
              <span className="caption grow">
                {noun.charAt(0).toUpperCase() + noun.slice(1)} {index + 1}
              </span>
            ) : null}
            {!compact && items.length > 1 ? (
              <>
                <button type="button" className="icon-btn" disabled={index === 0} aria-label={`Move ${noun} ${index + 1} up`} onClick={() => onChange(moveItem(items, index, -1))}>
                  <ArrowUp size={16} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  disabled={index === items.length - 1}
                  aria-label={`Move ${noun} ${index + 1} down`}
                  onClick={() => onChange(moveItem(items, index, 1))}>
                  <ArrowDown size={16} />
                </button>
              </>
            ) : null}
            {duplicate && items.length < max ? (
              <button
                type="button"
                className="icon-btn"
                aria-label={`Duplicate ${noun} ${index + 1}`}
                onClick={() => onChange([...items.slice(0, index + 1), duplicate(item), ...items.slice(index + 1)])}>
                <Copy size={16} />
              </button>
            ) : null}
            <button
              type="button"
              className="icon-btn"
              disabled={items.length <= min}
              aria-label={`Remove ${noun} ${index + 1}`}
              onClick={() => onChange(items.filter((_, i) => i !== index))}>
              <Morph when={compact} on={X} off={Trash2} size={16} />
            </button>
          </div>
        </div>
      ))}
      {items.length < max ? (
        <button type="button" className="btn btn-ghost btn-block" onClick={() => onChange([...items, make()])}>
          <Plus size={16} /> {addLabel}
        </button>
      ) : null}
    </div>
  );
}

/* ---------- Clear ---------- */

/** "Clear form" with a confirm, so a stray click loses nothing. */
export function ClearFormButton({ what, detail, onClear }: { what: string; detail?: string; onClear: () => void }) {
  return (
    <button
      type="button"
      className="btn btn-ghost form-clear"
      onClick={() => {
        void confirm({
          title: `Clear the ${what}?`,
          message: detail ?? 'Every field will be emptied. This cannot be undone.',
          confirmLabel: 'Clear',
          cancelLabel: 'Keep',
          tone: 'danger',
        }).then((yes) => {
          if (yes) onClear();
        });
      }}>
      <Trash2 size={16} /> Clear form
    </button>
  );
}
