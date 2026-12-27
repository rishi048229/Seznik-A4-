/**
 * B5 home: a tall deep-green hero with a large title and a live printer (an A4 sheet slowly feeds out).
 * Scrolling lifts the hero under a slim pinned bar whose row crossfades to a compact title and printer chip.
 * Content sits on a light sheet that overlaps the hero edge.
 */
import { motion, useTransform, type MotionValue } from 'motion/react';
import { useState } from 'react';

import type { LabPage } from '../types';
import { Icon } from '../shared/Icon';
import type { GlyphName } from '../shared/glyphs';
import { A4Thumb, PrinterPhoto, type PageKind } from '../shared/parts';
import { INBOX, PRINTER, RECENTS, THERMAL_NOTE, USER } from '../shared/data';
import { Ico, SectionHead, SourceChip, TopBar, rise, useHeroScroll } from './ui';

type Nav = (p: LabPage) => void;

/** Hero is 470px tall (the top 104px sit under the bar); the sheet overlaps its last 28px. */
const HERO = 470;

/* ------------------------------------------------------------------ bar pieces */

export function Wordmark() {
  return (
    <span className="b5-wordmark">
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
        <rect width="26" height="26" rx="8" fill="#fff" />
        <path d="M8 16.5c1 1.3 2.7 2 4.7 2 2.6 0 4.3-1.2 4.3-3 0-4-8.6-2.2-8.6-6.3C8.4 7.5 10 6.5 12.4 6.5c1.7 0 3.1.6 4 1.6" fill="none" stroke="#00652D" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      Seznik
    </span>
  );
}

export function PrinterChip({ onClick }: { onClick?: () => void }) {
  return (
    <button className="b5-chip-printer" onClick={onClick}>
      <i className="b5-pulse" />
      {PRINTER.name}
      <span>{PRINTER.battery}%</span>
    </button>
  );
}

/* ------------------------------------------------------------------ hero */

function LivePrinter() {
  return (
    <div className="b5-live-printer">
      <span className="b5-printer-glow" />
      <div className="b5-printer-body">
        <PrinterPhoto model={PRINTER.model} height={64} />
        <i className="b5-led" />
      </div>
      <div className="b5-feed">
        <div className="b5-feed-sheet">
          <A4Thumb kind="affidavit" width={190} />
        </div>
      </div>
    </div>
  );
}

function Hero({ scrollY, onNavigate }: { scrollY: MotionValue<number>; onNavigate: Nav }) {
  const titleO = useTransform(scrollY, [0, 110], [1, 0]);
  const titleScale = useTransform(scrollY, [0, 140], [1, 0.9]);
  const artY = useTransform(scrollY, [0, 320], [0, 120]);
  const artO = useTransform(scrollY, [140, 320], [1, 0]);
  const artScale = useTransform(scrollY, [0, 320], [1, 0.9]);
  return (
    <div className="b5-hero" style={{ height: HERO }}>
      <span className="b5-hero-glow" />
      <span className="b5-hero-lines" />
      <motion.div className="b5-hero-copy" style={{ opacity: titleO, scale: titleScale }}>
        <span className="b5-eyebrow">Good morning, {USER.first}</span>
        <h1>
          Print anything,
          <br />
          <em>anywhere.</em>
        </h1>
        <button className="b5-status-line" onClick={() => onNavigate('me')}>
          <i className="b5-pulse" />
          {PRINTER.name} connected
          <b>·</b>
          {PRINTER.battery}% battery
          <b>·</b>
          {PRINTER.sheetsLeft} sheets
        </button>
      </motion.div>
      <motion.div className="b5-hero-art" style={{ y: artY, opacity: artO, scale: artScale }}>
        <LivePrinter />
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ sections */

const QUICK: { id: string; label: string; hint: string; icon: GlyphName; tint: string; ink: string }[] = [
  { id: 'canvas', label: 'Canvas', hint: 'Design any A4 page', icon: 'layers', tint: '#D9F1E3', ink: '#0B7A3B' },
  { id: 'pdf', label: 'PDF editor', hint: 'Edit, sign and fill', icon: 'document', tint: '#E4ECFF', ink: '#3D6BE0' },
  { id: 'convert', label: 'Convert', hint: 'Word, image, MD to PDF', icon: 'upload', tint: '#FFE2D9', ink: '#B4462B' },
  { id: 'scan', label: 'Scan', hint: 'Paper to clean PDF', icon: 'scan', tint: '#FFF2C6', ink: '#8A6A00' },
];

function QuickStart({ onNavigate }: { onNavigate: Nav }) {
  return (
    <motion.section className="b5-sec b5-sec-first" {...rise(0)}>
      <SectionHead title="Quick start" />
      <div className="b5-quick">
        {QUICK.map((q) => (
          <button key={q.id} className="b5-quick-tile" style={{ ['--tint' as string]: q.tint, ['--qi' as string]: q.ink }} onClick={() => onNavigate('create')}>
            <span className="b5-quick-ico">
              <Icon name={q.icon} size={24} color="#141B18" accent={q.ink} soft="rgba(255,255,255,0.7)" />
            </span>
            <span className="b5-quick-go">
              <Ico name="arrow" size={15} sw={2} />
            </span>
            <strong>{q.label}</strong>
            <span>{q.hint}</span>
          </button>
        ))}
      </div>
    </motion.section>
  );
}

function ContinueEditing({ onNavigate }: { onNavigate: Nav }) {
  const progress = [0.8, 1, 0.5, 1];
  return (
    <motion.section className="b5-sec" {...rise(1)}>
      <SectionHead title="Continue editing" action="All pages" onAction={() => onNavigate('jobs')} />
      <div className="b5-hscroll">
        {RECENTS.map((r, i) => (
          <button key={r.id} className="b5-cont" onClick={() => onNavigate('create')}>
            <span className="b5-cont-well">
              <A4Thumb kind={r.kind} width={58} />
            </span>
            <span className="b5-cont-main">
              <span className="b5-tag">{r.tool}</span>
              <strong>{r.title}</strong>
              <small>{r.meta}</small>
              <span className="b5-cont-bar">
                <i style={{ width: `${progress[i] * 100}%` }} />
              </span>
            </span>
          </button>
        ))}
      </div>
    </motion.section>
  );
}

function Inbox({ onNavigate }: { onNavigate: Nav }) {
  return (
    <motion.section className="b5-sec" {...rise(2)}>
      <SectionHead title="Print inbox" count={`${INBOX.length} new`} action="Open" onAction={() => onNavigate('jobs')} />
      <div className="b5-card b5-inbox">
        <div className="b5-inbox-head">
          <span className="b5-inbox-ico">
            <Icon name="web" size={20} color="#0B7A3B" />
          </span>
          <span>
            <strong>Sent to your printer</strong>
            <small>From the Seznik website and your connected AI</small>
          </span>
        </div>
        {INBOX.map((it) => (
          <div key={it.id} className="b5-row">
            <span className="b5-thumb-well">
              <A4Thumb kind={it.kind} width={32} />
            </span>
            <span className="b5-row-main">
              <strong>{it.title}</strong>
              <span className="b5-row-meta">
                <SourceChip from={it.from} />
                <span>{it.when}</span>
              </span>
            </span>
            <button className="b5-round-btn" aria-label={`Print ${it.title}`} onClick={() => onNavigate('jobs')}>
              <Icon name="printer" size={19} color="#0B7A3B" />
            </button>
          </div>
        ))}
        <div className="b5-inbox-foot">
          <button className="b5-btn-primary" onClick={() => onNavigate('jobs')}>
            <Icon name="printer" size={18} color="#fff" accent="#C9F5DA" />
            Print all on {PRINTER.name}
          </button>
        </div>
      </div>
    </motion.section>
  );
}

const PROFESSIONS: { id: string; label: string; items: { title: string; kind: PageKind; premium?: boolean }[] }[] = [
  { id: 'adv', label: 'Advocates', items: [{ title: 'General affidavit', kind: 'affidavit' }, { title: 'Legal notice', kind: 'notice', premium: true }, { title: 'Rent agreement', kind: 'letter' }, { title: 'Vakalatnama', kind: 'affidavit', premium: true }] },
  { id: 'police', label: 'Police', items: [{ title: 'Missing person', kind: 'notice' }, { title: 'Lost item report', kind: 'letter' }, { title: 'Duty roster', kind: 'labels', premium: true }, { title: 'Station notice', kind: 'notice' }] },
  { id: 'teach', label: 'Teachers', items: [{ title: 'Fractions worksheet', kind: 'worksheet' }, { title: 'Merit certificate', kind: 'certificate', premium: true }, { title: 'Question paper', kind: 'pdf' }, { title: 'Colouring sheet', kind: 'colouring' }] },
  { id: 'stud', label: 'Students', items: [{ title: 'Modern CV', kind: 'resume', premium: true }, { title: 'Class notes', kind: 'letter' }, { title: 'Practice sheet', kind: 'worksheet' }, { title: 'Project cover', kind: 'certificate' }] },
  { id: 'shop', label: 'Shops', items: [{ title: 'Price labels', kind: 'labels' }, { title: 'Bill of supply', kind: 'invoice' }, { title: 'Offer poster', kind: 'notice', premium: true }, { title: 'Shop letterhead', kind: 'letter' }] },
];

function ByProfession({ onNavigate }: { onNavigate: Nav }) {
  const [pick, setPick] = useState(PROFESSIONS[0].id);
  const prof = PROFESSIONS.find((p) => p.id === pick) ?? PROFESSIONS[0];
  return (
    <motion.section className="b5-sec" {...rise(3)}>
      <SectionHead title="Templates for your work" action="See all" onAction={() => onNavigate('create')} />
      <div className="b5-seg-chips" role="tablist">
        {PROFESSIONS.map((p) => (
          <button key={p.id} role="tab" aria-selected={pick === p.id} className={pick === p.id ? 'on' : ''} onClick={() => setPick(p.id)}>
            {pick === p.id && <motion.span layoutId="b5-prof" className="b5-seg-chip-bg" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
            <span>{p.label}</span>
          </button>
        ))}
      </div>
      <div className="b5-hscroll b5-tpl-row">
        {prof.items.map((t, i) => (
          <motion.button key={`${prof.id}-${t.title}`} className="b5-tpl" onClick={() => onNavigate('create')} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <span className="b5-tpl-stage">
              <A4Thumb kind={t.kind} width={84} />
              {t.premium && (
                <span className="b5-plus-badge">
                  <Ico name="star" size={10} sw={2.6} />
                  Plus
                </span>
              )}
            </span>
            <strong>{t.title}</strong>
          </motion.button>
        ))}
      </div>
    </motion.section>
  );
}

function WhatsNew({ onNavigate }: { onNavigate: Nav }) {
  return (
    <motion.section className="b5-sec" {...rise(4)}>
      <div className="b5-new">
        <span className="b5-new-glow" />
        <span className="b5-new-tag">New</span>
        <h3>Ask your AI for a page. It prints here.</h3>
        <p>Connect Claude, ChatGPT or Gemini once. Ask for an affidavit or a worksheet and it lands in your print inbox.</p>
        <div className="b5-flow" aria-hidden="true">
          <span className="b5-flow-node">
            <Ico name="spark" size={20} color="#FFB7A4" />
          </span>
          <span className="b5-flow-line">
            <i />
          </span>
          <span className="b5-flow-node sheet">
            <A4Thumb kind="worksheet" width={26} />
          </span>
          <span className="b5-flow-line">
            <i style={{ animationDelay: '0.9s' }} />
          </span>
          <span className="b5-flow-node">
            <Icon name="printer" size={20} color="#fff" accent="#7BE3A5" />
          </span>
        </div>
        <div className="b5-new-actions">
          <button className="b5-btn-white" onClick={() => onNavigate('me')}>
            Connect an AI
          </button>
          <button className="b5-link light">How it works</button>
        </div>
      </div>
    </motion.section>
  );
}

function ThermalNote() {
  return (
    <motion.section className="b5-sec" {...rise(5)}>
      <div className="b5-note">
        <span className="b5-note-ico">
          <Ico name="info" size={18} sw={2} />
        </span>
        <div>
          <strong>About thermal paper</strong>
          <p>{THERMAL_NOTE}</p>
          <button className="b5-link">
            Get long-life paper <Ico name="arrow" size={14} sw={2} />
          </button>
        </div>
      </div>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ screen */

export function Home({ onNavigate, still }: { onNavigate: Nav; still?: boolean }) {
  const { scroller, scrollY } = useHeroScroll();
  return (
    <>
      <div className="b5-scroll" ref={scroller} aria-hidden={still || undefined}>
        <Hero scrollY={scrollY} onNavigate={onNavigate} />
        <div className="b5-sheet">
          <QuickStart onNavigate={onNavigate} />
          <ContinueEditing onNavigate={onNavigate} />
          <Inbox onNavigate={onNavigate} />
          <ByProfession onNavigate={onNavigate} />
          <WhatsNew onNavigate={onNavigate} />
          <ThermalNote />
          <p className="b5-foot">Seznik A4 Print · {USER.full}</p>
        </div>
      </div>
      <TopBar
        scrollY={scrollY}
        from={90}
        to={150}
        edge={HERO - 28 - 104}
        restLeft={<Wordmark />}
        restRight={
          <>
            <button className="b5-glass-btn" aria-label="Print inbox, 2 new" onClick={() => onNavigate('jobs')}>
              <Ico name="bell" size={20} />
              <span className="b5-badge">{INBOX.length}</span>
            </button>
            <button className="b5-avatar" aria-label="Your account" onClick={() => onNavigate('me')}>
              {USER.initials}
            </button>
          </>
        }
        compactTitle="Print anything"
        compactRight={<PrinterChip onClick={() => onNavigate('me')} />}
      />
    </>
  );
}
