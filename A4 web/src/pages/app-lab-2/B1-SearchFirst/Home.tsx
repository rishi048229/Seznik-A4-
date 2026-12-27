/**
 * B1 home: greeting header with printer chip and avatar, a big search field with filter chips that pins to the
 * top on scroll (the greeting scrolls away), then Continue editing, Print inbox, Top tools, Converters,
 * Spaces, Templates and the thermal paper note.
 */
import { motion } from 'motion/react';
import { useRef, useState, type ReactNode, type UIEvent } from 'react';

import { CONVERTERS, INBOX, PRINTER, RECENTS, SPACES, TEMPLATES, THERMAL_NOTE, TOP_TOOLS, USER } from '../shared/data';
import { Icon } from '../shared/Icon';
import { A4Thumb, PrinterPhoto, StatusBar } from '../shared/parts';
import type { LabPage } from '../types';
import { Ic } from './ui';

type Nav = (p: LabPage) => void;

export const CHIPS: { id: string; color: string }[] = [
  { id: 'All', color: '#141B18' },
  { id: 'Legal', color: '#0B7A3B' },
  { id: 'Study', color: '#3D6BE0' },
  { id: 'Kids', color: '#E2683C' },
  { id: 'Office', color: '#6B4FD8' },
  { id: 'Tattoo', color: '#9A6BFF' },
];

const FORMAT: Record<string, [string, string]> = {
  'Word → PDF': ['DOC', '#3D6BE0'],
  'Image → PDF': ['JPG', '#E2683C'],
  'Markdown → PDF': ['MD', '#2F3431'],
  'Excel → PDF': ['XLS', '#0B7A3B'],
  'PDF → Image': ['PDF', '#C93D26'],
  'Merge PDF': ['PDF', '#C93D26'],
  Compress: ['PDF', '#C93D26'],
  'Unlock PDF': ['PDF', '#C93D26'],
};

const EASE = [0.22, 0.8, 0.24, 1] as const;
export const rise = (i: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay: 0.04 + i * 0.05, ease: EASE },
});

export function SecHead({ title, sub, action, onAction }: { title: string; sub?: string; action?: string; onAction?: () => void }) {
  return (
    <div className="b1-sec-h">
      <div>
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {action && (
        <button className="b1-link" onClick={onAction}>
          {action}
          <Ic name="chevR" size={15} sw={2} />
        </button>
      )}
    </div>
  );
}

function PrinterChip({ onClick }: { onClick: () => void }) {
  return (
    <button className="b1-pchip press" onClick={onClick} aria-label={`${PRINTER.name} connected, battery ${PRINTER.battery} percent`}>
      <span className="b1-pchip-ph">
        <PrinterPhoto model={PRINTER.model} style={{ width: 22, height: 16 }} />
        <i className="b1-live" />
      </span>
      <b>{PRINTER.name}</b>
      <span className="b1-pchip-bat">
        <i style={{ width: `${PRINTER.battery}%` }} />
      </span>
      <span className="b1-pchip-pct">{PRINTER.battery}%</span>
    </button>
  );
}

export function Avatar({ size = 40, onClick }: { size?: number; onClick?: () => void }) {
  return (
    <button className="b1-avatar press" style={{ width: size, height: size, fontSize: size }} onClick={onClick} aria-label="Your account">
      <span>{USER.initials}</span>
    </button>
  );
}

function Section({ i, children, className }: { i: number; children: ReactNode; className?: string }) {
  return (
    <motion.section className={`b1-sec${className ? ` ${className}` : ''}`} {...rise(i)}>
      {children}
    </motion.section>
  );
}

export function Home({ onNavigate, inert = false }: { onNavigate: Nav; inert?: boolean }) {
  const [pinned, setPinned] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [chip, setChip] = useState('All');
  const headRef = useRef<HTMLElement>(null);

  // The search block sticks once the greeting header has scrolled away.
  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    const y = e.currentTarget.scrollTop;
    setScrolled(y > 2);
    setPinned(y >= (headRef.current?.offsetHeight ?? 120) - 1);
  };

  const recents = chip === 'All' ? RECENTS : RECENTS.filter((r) => r.tool === chip);
  const templates = chip === 'All' ? TEMPLATES : TEMPLATES.filter((t) => t.space === chip);

  return (
    <div className="b1-screen" inert={inert}>
      <div className={`b1-status${pinned ? ' solid' : scrolled ? ' scrolled' : ''}`}>
        <StatusBar />
      </div>

      <div className="b1-scroll b1-home" onScroll={onScroll}>
        <header ref={headRef} className="b1-top">
          <div className="b1-toprow">
            <PrinterChip onClick={() => onNavigate('me')} />
            <div className="b1-toprow-r">
              <button className="b1-iconbtn press" aria-label="Notifications">
                <Ic name="bell" size={20} />
                <i className="b1-dot" />
              </button>
              <Avatar onClick={() => onNavigate('me')} />
            </div>
          </div>
          <motion.p className="b1-date" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}>
            Saturday, 26 December
          </motion.p>
          <motion.h1 className="b1-hello" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.04, ease: EASE }}>
            Good morning, {USER.first}
          </motion.h1>
        </header>

        <div className={`b1-sticky${pinned ? ' pinned' : ''}`}>
          <div className="b1-searchrow">
            <div className="b1-search" role="search">
              <Icon name="search" size={21} color="#2F3431" />
              <span className="b1-ph">
                Search
                <span className="b1-ticker" aria-hidden="true">
                  <span className="b1-ticker-in">
                    <span>tools, templates, files</span>
                    <span>affidavits and notices</span>
                    <span>Word to PDF</span>
                    <span>kids worksheets</span>
                    <span>tools, templates, files</span>
                  </span>
                </span>
              </span>
              <span className="b1-search-acts">
                <button aria-label="Scan to search" className="press">
                  <Icon name="scan" size={20} color="#2F3431" />
                </button>
                <button aria-label="Search by voice" className="press">
                  <Ic name="mic" size={20} color="#2F3431" />
                </button>
              </span>
            </div>
            <div className="b1-mini" aria-hidden={!pinned}>
              <Avatar size={36} onClick={() => onNavigate('me')} />
            </div>
          </div>
          <div className="b1-chips" role="tablist" aria-label="Filter">
            {CHIPS.map((c) => (
              <button key={c.id} role="tab" aria-selected={chip === c.id} className={`press${chip === c.id ? ' on' : ''}`} onClick={() => setChip(c.id)}>
                {c.id !== 'All' && <i style={{ background: c.color }} />}
                {c.id}
              </button>
            ))}
          </div>
        </div>

        <Section i={0}>
          <SecHead title="Continue editing" action="See all" onAction={() => onNavigate('jobs')} />
          {recents.length ? (
            <div className="b1-rail">
              {recents.map((r) => (
                <button key={r.id} className="b1-cont press">
                  <span className="b1-cont-art">
                    <span className="b1-tag">{r.tool}</span>
                    <A4Thumb kind={r.kind} width={88} />
                  </span>
                  <b>{r.title}</b>
                  <small>{r.meta.split(' · ')[0]}</small>
                </button>
              ))}
            </div>
          ) : (
            <button className="b1-empty press" onClick={() => onNavigate(chip === 'Tattoo' ? 'tattoos' : 'create')}>
              <span className="b1-empty-ico">
                <Icon name={chip === 'Tattoo' ? 'tattoo' : 'plus'} size={22} color="#0B7A3B" />
              </span>
              <span>
                <b>No {chip.toLowerCase()} pages yet</b>
                <small>{chip === 'Tattoo' ? 'Open the tattoo studio to print a stencil' : 'Start one from a template'}</small>
              </span>
              <Ic name="chevR" size={18} color="#959C98" />
            </button>
          )}
        </Section>

        <motion.button className="b1-inbox press" onClick={() => onNavigate('jobs')} {...rise(1)}>
          <span className="b1-inbox-stack">
            <A4Thumb kind={INBOX[0].kind} width={36} />
            <A4Thumb kind={INBOX[1].kind} width={36} />
          </span>
          <span className="b1-inbox-txt">
            <span className="b1-eyebrow">
              <i className="b1-live" />
              Print inbox
            </span>
            <b>{INBOX.length} pages waiting</b>
            <small>
              {INBOX[0].from} · {INBOX[1].from} · since {INBOX[1].when}
            </small>
          </span>
          <span className="b1-inbox-btn">
            <Icon name="printer" size={18} color="#fff" accent="#B9F0CF" />
            Print
          </span>
        </motion.button>

        <Section i={2}>
          <SecHead title="Top tools" action="All tools" />
          <div className="b1-tools">
            {TOP_TOOLS.map((t) => (
              <button key={t.id} className="b1-tool press" onClick={() => onNavigate('create')}>
                <span className="b1-tool-ico" style={{ background: t.tint }}>
                  <Icon name={t.icon} size={26} color="#141B18" />
                </span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </Section>

        <Section i={3}>
          <SecHead title="Convert to PDF" sub="Word, images, Markdown and more, on your phone" />
          <div className="b1-rail b1-rail-pills">
            {CONVERTERS.map((c) => {
              const [fmt, color] = FORMAT[c] ?? ['PDF', '#C93D26'];
              return (
                <button key={c} className="b1-conv press">
                  <span className="b1-fmt" style={{ background: color }}>
                    {fmt}
                  </span>
                  {c}
                </button>
              );
            })}
          </div>
        </Section>

        <Section i={4}>
          <SecHead title="Spaces" action="Browse" />
          <div className="b1-spaces">
            {SPACES.map((s) => (
              <button key={s.id} className="b1-space press" style={{ ['--c' as string]: s.color }}>
                <span className="b1-space-art">
                  <A4Thumb kind={s.kind} width={58} className="b1-space-back" />
                  <A4Thumb kind={s.kind} width={64} className="b1-space-front" />
                </span>
                <span className="b1-space-meta">
                  <b>{s.label}</b>
                  <small>{s.count} templates</small>
                </span>
              </button>
            ))}
          </div>
        </Section>

        <Section i={5}>
          <SecHead title="Templates" sub={chip === 'All' ? 'Ready to print, 300+ pages' : `${chip} templates`} action="See all" />
          {templates.length ? (
            <div className="b1-tpls">
              {templates.map((t) => (
                <button key={t.id} className="b1-tpl press">
                  <span className="b1-tpl-art">
                    {t.premium && (
                      <span className="b1-plus">
                        <Ic name="star" size={10} color="#FFB7A4" sw={2.4} />
                        Plus
                      </span>
                    )}
                    <A4Thumb kind={t.kind} width={64} />
                  </span>
                  <b>{t.title}</b>
                  <small>{t.space}</small>
                </button>
              ))}
            </div>
          ) : (
            <p className="b1-muted">No {chip.toLowerCase()} templates in this list yet.</p>
          )}
        </Section>

        <motion.aside className="b1-note" {...rise(6)}>
          <span className="b1-note-ico">
            <Ic name="paper" size={20} color="#B4502F" />
          </span>
          <span>
            <b>Keeping records?</b>
            <small>{THERMAL_NOTE}</small>
            <button className="b1-link">
              Get long-life paper
              <Ic name="arrowR" size={15} sw={2} />
            </button>
          </span>
        </motion.aside>

        <div className="b1-pad" />
      </div>
    </div>
  );
}
