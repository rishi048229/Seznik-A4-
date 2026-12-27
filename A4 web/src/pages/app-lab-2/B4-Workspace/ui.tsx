/**
 * B4 building blocks: the compact pro top bar (desk switcher, search, avatar), segmented control, quick actions,
 * file rows with status pills, grouped cards.
 */
import { motion } from 'motion/react';
import type { ReactNode } from 'react';

import { USER } from '../shared/data';
import { Icon, type GlyphName } from '../shared/Icon';
import { A4Thumb, StatusBar, type PageKind } from '../shared/parts';
import { Ic, type IcName } from './art';
import type { FileStatus } from './data';

export function DeskMark({ letter, color, size = 28 }: { letter: string; color: string; size?: number }) {
  return (
    <span className="b4-mark" style={{ width: size, height: size, background: color, fontSize: Math.round(size * 0.46) }}>
      {letter}
    </span>
  );
}

export interface Seg<T extends string> {
  id: T;
  label: string;
  count?: number;
}

export function Segmented<T extends string>({ id, items, value, onChange }: { id: string; items: Seg<T>[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="b4-seg" role="tablist" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
      {items.map((it) => (
        <button key={it.id} role="tab" aria-selected={value === it.id} className={value === it.id ? 'on' : ''} onClick={() => onChange(it.id)}>
          {value === it.id && <motion.span layoutId={`b4-seg-${id}`} className="b4-seg-thumb" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />}
          <span className="b4-seg-l">
            {it.label}
            {it.count ? <em>{it.count}</em> : null}
          </span>
        </button>
      ))}
    </div>
  );
}

export function QuickAction({ icon, ic, label, onClick, on }: { icon?: GlyphName; ic?: IcName; label: string; onClick?: () => void; on?: boolean }) {
  return (
    <button className={`b4-qa press${on ? ' on' : ''}`} onClick={onClick}>
      {icon ? <Icon name={icon} size={17} color="#2F3431" /> : ic ? <Ic name={ic} size={17} color="#2F3431" /> : null}
      {label}
    </button>
  );
}

/** Compact top bar: desk switcher button, search, avatar. Optional segmented control and quick-action row. */
export function TopBar({
  eyebrow,
  title,
  mark,
  onTitle,
  scrolled,
  right,
  seg,
  actions,
}: {
  eyebrow: string;
  title: string;
  mark: ReactNode;
  onTitle?: () => void;
  scrolled: boolean;
  right?: ReactNode;
  seg?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className={`b4-head${scrolled ? ' scrolled' : ''}`}>
      <StatusBar />
      <div className="b4-bar">
        <button className="b4-switch press" onClick={onTitle} aria-haspopup={onTitle ? 'dialog' : undefined}>
          {mark}
          <span className="b4-switch-txt">
            <small>{eyebrow}</small>
            <b>
              {title}
              {onTitle && <Ic name="updown" size={15} color="#959C98" sw={2} />}
            </b>
          </span>
        </button>
        <div className="b4-bar-r">
          {right ?? (
            <>
              <button className="b4-ibtn press" aria-label="Search">
                <Icon name="search" size={20} color="#141B18" />
              </button>
              <span className="b4-av" aria-label={USER.full}>
                {USER.initials}
                <i />
              </span>
            </>
          )}
        </div>
      </div>
      {seg && <div className="b4-seg-wrap">{seg}</div>}
      {actions && (
        <div className="b4-qa-wrap">
          <div className="b4-qa-row">{actions}</div>
        </div>
      )}
    </header>
  );
}

const PILL: Record<FileStatus, { label: string; cls: string }> = {
  synced: { label: 'Synced', cls: 'ok' },
  printing: { label: 'Printing', cls: 'info' },
  draft: { label: 'Draft', cls: 'mute' },
  failed: { label: 'Failed', cls: 'bad' },
  inbox: { label: 'In inbox', cls: 'warn' },
};

export function StatusPill({ status, label }: { status: FileStatus; label?: string }) {
  const p = PILL[status];
  return (
    <span className={`b4-pill ${p.cls}`}>
      {status === 'synced' && <Ic name="cloud" size={12} sw={2.2} />}
      {status === 'printing' && <span className="b4-spin" />}
      {status === 'failed' && <Ic name="info" size={12} sw={2.2} />}
      {label ?? p.label}
    </span>
  );
}

export function SourceTag({ from }: { from: string }) {
  const web = from === 'Website';
  return (
    <span className={`b4-src${web ? '' : ' ai'}`}>
      <Ic name={web ? 'globe' : 'sparkle'} size={11} sw={2.2} />
      {from}
    </span>
  );
}

export function FileRow({ kind, title, meta, right, pinned }: { kind: PageKind; title: string; meta: ReactNode; right?: ReactNode; pinned?: boolean }) {
  return (
    <div className="b4-row">
      <span className="b4-thumb">
        <A4Thumb kind={kind} width={32} />
      </span>
      <span className="b4-row-txt">
        <b>
          {title}
          {pinned && <Ic name="pin" size={12} color="#959C98" sw={2} />}
        </b>
        <span className="b4-row-meta">{meta}</span>
      </span>
      {right}
    </div>
  );
}

export function GroupHead({ title, note, action, onAction }: { title: string; note?: string; action?: string; onAction?: () => void }) {
  return (
    <div className="b4-gh">
      <span>
        {title}
        {note && <small>{note}</small>}
      </span>
      {action && (
        <button className="b4-gh-a" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}

export const fade = (i: number) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay: 0.03 + i * 0.045, ease: [0.22, 0.8, 0.24, 1] as const },
});
