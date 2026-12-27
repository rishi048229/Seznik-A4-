/**
 * B2 home: a wallet-style header (avatar, greeting, search, inbox bell), a swipeable brand card
 * (printer, then cloud), four round actions, and clean grouped sections underneath.
 */
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useRef, useState, type UIEvent } from 'react';

import type { LabPage } from '../types';
import { Icon } from '../shared/Icon';
import { A4Thumb, PrinterPhoto, StatusBar } from '../shared/parts';
import { CLOUD, INBOX, PRINTER, RECENTS, SPACES, TEMPLATES, THERMAL_NOTE, USER } from '../shared/data';
import { BatteryRing, Ico, SectionHead, SourceChip, rise } from './ui';

type Nav = (p: LabPage) => void;

const SPACE_SHORT: Record<string, string> = { legal: 'Legal', study: 'Study', kids: 'Kids', office: 'Office' };

/* ------------------------------------------------------------------ header */

function Header({ onNavigate, edge }: { onNavigate: Nav; edge: MotionValue<number> }) {
  return (
    <header className="b2-head">
      <StatusBar />
      <div className="b2-head-row">
        <button className="b2-avatar" onClick={() => onNavigate('me')} aria-label="Your account">
          {USER.initials}
          <i className="b2-avatar-dot" />
        </button>
        <div className="b2-greet">
          <span>Good morning</span>
          <strong>{USER.full}</strong>
        </div>
        <button className="b2-iconbtn" aria-label="Search">
          <Ico name="search" size={21} />
        </button>
        <button className="b2-iconbtn" aria-label="Print inbox, 2 waiting" onClick={() => onNavigate('jobs')}>
          <Ico name="bell" size={21} />
          <span className="b2-badge">{INBOX.length}</span>
        </button>
      </div>
      <motion.i className="b2-head-line" style={{ opacity: edge }} />
    </header>
  );
}

/* ------------------------------------------------------------------ cards */

function PrinterCard() {
  return (
    <article className="b2-card b2-card-printer">
      <span className="b2-card-tex" />
      <span className="b2-card-rings" />
      <span className="b2-card-sweep" />
      <div className="b2-card-top">
        <div>
          <span className="b2-eyebrow">My printer</span>
          <h3>{PRINTER.name}</h3>
          <span className="b2-card-id">
            <Ico name="bt" size={13} sw={2} />
            {PRINTER.btName}
          </span>
        </div>
        <span className="b2-live">
          <i />
          Connected
        </span>
      </div>
      <div className="b2-card-photo">
        <PrinterPhoto model={PRINTER.model} height={66} />
        <span className="b2-card-floor" />
      </div>
      <div className="b2-card-stats">
        <div className="b2-stat">
          <span className="b2-ring">
            <BatteryRing value={PRINTER.battery} />
            <b>{PRINTER.battery}</b>
          </span>
          <span>
            <small>Battery</small>
            <strong>About 3 h</strong>
          </span>
        </div>
        <i className="b2-stat-sep" />
        <div className="b2-stat">
          <span>
            <small>Paper</small>
            <strong>{PRINTER.sheetsLeft} sheets</strong>
          </span>
        </div>
        <i className="b2-stat-sep" />
        <div className="b2-stat">
          <span>
            <small>Cloud</small>
            <strong>
              <Ico name="check" size={13} sw={2.4} color="#7BE3A5" /> {CLOUD.lastSync}
            </strong>
          </span>
        </div>
      </div>
    </article>
  );
}

function CloudCard({ onNavigate }: { onNavigate: Nav }) {
  const pct = (mb: number) => `${(mb / CLOUD.totalMb) * 100}%`;
  return (
    <article className="b2-card b2-card-cloud">
      <span className="b2-card-tex" />
      <span className="b2-card-glow" />
      <div className="b2-card-top">
        <div>
          <span className="b2-eyebrow">Seznik Cloud</span>
          <h3 className="b2-cloud-big">
            {CLOUD.usedMb} MB <small>of {CLOUD.totalMb} MB</small>
          </h3>
        </div>
        <span className="b2-plus-tag">
          <Ico name="star" size={12} sw={2.2} />
          Plus
        </span>
      </div>
      <div className="b2-meter" aria-label={`${CLOUD.usedMb} of ${CLOUD.totalMb} MB used`}>
        <motion.i style={{ background: '#5FD891' }} initial={{ width: 0 }} animate={{ width: pct(22) }} transition={{ duration: 0.9, delay: 0.2 }} />
        <motion.i style={{ background: '#B9EDCD' }} initial={{ width: 0 }} animate={{ width: pct(10) }} transition={{ duration: 0.9, delay: 0.3 }} />
        <motion.i style={{ background: '#FFB7A4' }} initial={{ width: 0 }} animate={{ width: pct(6) }} transition={{ duration: 0.9, delay: 0.4 }} />
      </div>
      <div className="b2-legend">
        <span><i style={{ background: '#5FD891' }} />Pages 22 MB</span>
        <span><i style={{ background: '#B9EDCD' }} />Scans 10 MB</span>
        <span><i style={{ background: '#FFB7A4' }} />Photos 6 MB</span>
      </div>
      <div className="b2-cloud-foot">
        <p>Every page backed up and on the website. Plus adds premium templates.</p>
        <button className="b2-btn-white" onClick={() => onNavigate('me')}>
          Get Plus
        </button>
      </div>
    </article>
  );
}

function CardDeck({ onNavigate }: { onNavigate: Nav }) {
  const [slide, setSlide] = useState(0);
  const deck = useRef<HTMLDivElement>(null);
  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const i = Math.round(el.scrollLeft / (el.clientWidth - 30));
    if (i !== slide) setSlide(i);
  };
  const go = (i: number) => {
    const el = deck.current;
    if (el) el.scrollTo({ left: i * (el.clientWidth - 30), behavior: 'smooth' });
  };
  return (
    <motion.section className="b2-deck-wrap" {...rise(0)}>
      <div className="b2-deck" ref={deck} onScroll={onScroll}>
        <PrinterCard />
        <CloudCard onNavigate={onNavigate} />
      </div>
      <div className="b2-dots" role="tablist" aria-label="Cards">
        {[0, 1].map((i) => (
          <button key={i} role="tab" aria-selected={slide === i} aria-label={i ? 'Cloud card' : 'Printer card'} className={slide === i ? 'on' : ''} onClick={() => go(i)} />
        ))}
      </div>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ actions */

const ACTIONS = [
  { id: 'print', label: 'Print', icon: 'printer' as const, primary: true },
  { id: 'scan', label: 'Scan', icon: 'scan' as const },
  { id: 'pdf', label: 'PDF', icon: 'document' as const },
  { id: 'canvas', label: 'Canvas', icon: 'layers' as const },
];

function Actions({ onNavigate }: { onNavigate: Nav }) {
  return (
    <motion.div className="b2-actions" {...rise(1)}>
      {ACTIONS.map((a) => (
        <button key={a.id} className={`b2-action${a.primary ? ' primary' : ''}`} onClick={() => onNavigate(a.primary ? 'jobs' : 'create')}>
          <span className="b2-action-disc">
            <Icon name={a.icon} size={26} color={a.primary ? '#fff' : '#141B18'} accent={a.primary ? '#C9F5DA' : '#00B451'} soft={a.primary ? 'rgba(255,255,255,0.18)' : '#D9F1E3'} />
          </span>
          <span className="b2-action-label">{a.label}</span>
        </button>
      ))}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ sections */

function Inbox({ onNavigate }: { onNavigate: Nav }) {
  return (
    <motion.section className="b2-sec" {...rise(2)}>
      <SectionHead title="Print inbox" count={`${INBOX.length} waiting`} action="See all" onAction={() => onNavigate('jobs')} />
      <div className="b2-group">
        {INBOX.map((it) => (
          <div key={it.id} className="b2-row">
            <span className="b2-thumb-well">
              <A4Thumb kind={it.kind} width={34} />
            </span>
            <span className="b2-row-main">
              <strong>{it.title}</strong>
              <span className="b2-row-meta">
                <SourceChip from={it.from} />
                <span>Sent {it.when}</span>
              </span>
            </span>
            <button className="b2-pill-green" onClick={() => onNavigate('jobs')}>
              Print
            </button>
          </div>
        ))}
        <button className="b2-group-foot" onClick={() => onNavigate('jobs')}>
          <Icon name="printer" size={18} color="#0B7A3B" />
          Print both on {PRINTER.name}
          <Ico name="chev" size={16} />
        </button>
      </div>
    </motion.section>
  );
}

function Recents({ onNavigate }: { onNavigate: Nav }) {
  return (
    <motion.section className="b2-sec" {...rise(3)}>
      <SectionHead title="Recent pages" action="See all" onAction={() => onNavigate('jobs')} />
      <div className="b2-group">
        {RECENTS.map((r) => (
          <button key={r.id} className="b2-row b2-row-btn" onClick={() => onNavigate('create')}>
            <span className="b2-thumb-well">
              <A4Thumb kind={r.kind} width={34} />
            </span>
            <span className="b2-row-main">
              <strong>{r.title}</strong>
              <span className="b2-row-meta">
                <span>{r.meta}</span>
              </span>
            </span>
            <span className="b2-tag">{r.tool}</span>
            <span className="b2-chev">
              <Ico name="chev" size={16} />
            </span>
          </button>
        ))}
      </div>
    </motion.section>
  );
}

function Spaces({ onNavigate }: { onNavigate: Nav }) {
  return (
    <motion.section className="b2-sec" {...rise(4)}>
      <SectionHead title="Explore by space" action="All templates" onAction={() => onNavigate('create')} />
      <div className="b2-spaces">
        {SPACES.map((s) => (
          <button key={s.id} className="b2-space" style={{ ['--sc' as string]: s.color }} onClick={() => onNavigate('create')}>
            <span className="b2-space-text">
              <strong>{SPACE_SHORT[s.id] ?? s.label}</strong>
              <span>{s.count} templates</span>
            </span>
            <span className="b2-space-sheets">
              <A4Thumb kind={s.kind} width={54} className="back" />
              <A4Thumb kind={s.kind} width={58} className="front" />
            </span>
          </button>
        ))}
      </div>
    </motion.section>
  );
}

function Templates({ onNavigate }: { onNavigate: Nav }) {
  return (
    <motion.section className="b2-sec" {...rise(5)}>
      <SectionHead title="Popular templates" action="See all" onAction={() => onNavigate('create')} />
      <div className="b2-hscroll">
        {TEMPLATES.map((t) => (
          <button key={t.id} className="b2-tpl" onClick={() => onNavigate('create')}>
            <span className="b2-tpl-stage">
              <A4Thumb kind={t.kind} width={92} />
              {t.premium && (
                <span className="b2-plus-badge">
                  <Ico name="star" size={10} sw={2.6} />
                  Plus
                </span>
              )}
            </span>
            <strong>{t.title}</strong>
            <span>{t.space}</span>
          </button>
        ))}
      </div>
    </motion.section>
  );
}

function ThermalNote() {
  return (
    <motion.section className="b2-sec" {...rise(6)}>
      <div className="b2-note">
        <span className="b2-note-ico">
          <Ico name="shield" size={20} />
        </span>
        <div>
          <strong>Printing records you must keep?</strong>
          <p>{THERMAL_NOTE}</p>
          <button className="b2-link">
            Shop long-life paper <Ico name="arrow" size={14} sw={2} />
          </button>
        </div>
      </div>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ screen */

export function Home({ onNavigate, still }: { onNavigate: Nav; still?: boolean }) {
  const scroller = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: scroller });
  const edge = useTransform(scrollY, [0, 20], [0, 1]);
  return (
    <div className="b2-scroll" ref={scroller} aria-hidden={still || undefined}>
      <Header onNavigate={onNavigate} edge={edge} />
      <CardDeck onNavigate={onNavigate} />
      <Actions onNavigate={onNavigate} />
      <Inbox onNavigate={onNavigate} />
      <Recents onNavigate={onNavigate} />
      <Spaces onNavigate={onNavigate} />
      <Templates onNavigate={onNavigate} />
      <ThermalNote />
      <p className="b2-foot">Seznik A4 Print · signed in as {USER.full}</p>
    </div>
  );
}
