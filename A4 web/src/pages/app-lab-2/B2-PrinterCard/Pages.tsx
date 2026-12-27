/**
 * B2 secondary screens in the same wallet language: the + create sheet, Tattoos, Jobs and Me.
 */
import { AnimatePresence, motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useRef, useState, type ReactNode } from 'react';

import type { LabPage } from '../types';
import { Icon } from '../shared/Icon';
import type { GlyphName } from '../shared/glyphs';
import { A4Thumb, PrinterPhoto, StatusBar, type PageKind } from '../shared/parts';
import { CLOUD, CREATE_ACTIONS, INBOX, JOBS, PRINTER, TATTOOS, TEMPLATES, USER } from '../shared/data';
import { Home } from './Home';
import { BatteryRing, Ico, Monogram, SectionHead, SourceChip, rise, type IcoName } from './ui';
import { StencilSheet } from './stencils';

type Nav = (p: LabPage) => void;

/* ------------------------------------------------------------------ page frame */

function PageHead({ title, sub, edge, children }: { title: string; sub: string; edge: MotionValue<number>; children?: ReactNode }) {
  return (
    <header className="b2-head">
      <StatusBar />
      <div className="b2-head-row b2-page-row">
        <div className="b2-page-title">
          <h1>{title}</h1>
          <span>{sub}</span>
        </div>
        {children}
      </div>
      <motion.i className="b2-head-line" style={{ opacity: edge }} />
    </header>
  );
}

function usePageScroll() {
  const scroller = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: scroller });
  const edge = useTransform(scrollY, [0, 20], [0, 1]);
  return { scroller, edge };
}

/* ------------------------------------------------------------------ + create */

const TINT: Partial<Record<GlyphName, string>> = { layers: '#D9F1E3', grid: '#EDE4FF', document: '#E4ECFF', scan: '#FFF2C6', photo: '#FDE7F1', upload: '#FFE2D9', text: '#ECF0EE' };

export function CreateSheet({ onNavigate }: { onNavigate: Nav }) {
  const [blank, ...rest] = CREATE_ACTIONS;
  const tiles = [...rest, { id: 'ocr', label: 'Extract text', hint: 'OCR from a photo', icon: 'text' as GlyphName }];
  return (
    <>
      <div className="b2-behind">
        <Home onNavigate={onNavigate} still />
      </div>
      <motion.button className="b2-scrim" aria-label="Close" onClick={() => onNavigate('home')} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} />
      <motion.section
        className="b2-sheet"
        role="dialog"
        aria-label="Create"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 38 }}>
        <i className="b2-grab" />
        <div className="b2-sheet-head">
          <div>
            <h2>Create</h2>
            <span>Start a page, open a file or scan paper</span>
          </div>
          <button className="b2-iconbtn" aria-label="Close" onClick={() => onNavigate('home')}>
            <Ico name="close" size={20} />
          </button>
        </div>

        <button className="b2-feature" onClick={() => onNavigate('home')}>
          <span className="b2-card-tex" />
          <span className="b2-feature-ico">
            <Icon name={blank.icon} size={28} color="#fff" accent="#C9F5DA" soft="rgba(255,255,255,0.18)" />
          </span>
          <span className="b2-feature-text">
            <strong>{blank.label}</strong>
            <span>{blank.hint}</span>
          </span>
          <A4Thumb kind="letter" width={50} className="b2-feature-a4" />
        </button>

        <div className="b2-create-grid">
          {tiles.map((a, i) => (
            <motion.button key={a.id} className="b2-create-tile" onClick={() => onNavigate('home')} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 + i * 0.04 }}>
              <span className="b2-tile-ico" style={{ background: TINT[a.icon] ?? '#ECF0EE' }}>
                <Icon name={a.icon} size={22} color="#141B18" />
              </span>
              <span className="b2-tile-text">
                <strong>{a.label}</strong>
                <span>{a.hint}</span>
              </span>
            </motion.button>
          ))}
        </div>

        <SectionHead title="Recent templates" action="Browse all" />
        <div className="b2-hscroll b2-hscroll-tight">
          {TEMPLATES.slice(0, 5).map((t) => (
            <button key={t.id} className="b2-mini-tpl">
              <span className="b2-mini-stage">
                <A4Thumb kind={t.kind} width={62} />
                {t.premium && <span className="b2-plus-dot" title="Plus"><Ico name="star" size={9} sw={2.8} /></span>}
              </span>
              <span>{t.title}</span>
            </button>
          ))}
        </div>
      </motion.section>
    </>
  );
}

/* ------------------------------------------------------------------ tattoos */

const STYLES = ['All', 'Fine line', 'Mandala', 'Lettering', 'Floral', 'Tribal'];
const STENCILS = [
  ...TATTOOS.map((t, i) => ({ ...t, size: ['8 × 10 cm', '12 × 12 cm', '14 × 5 cm', '6 × 15 cm'][i] })),
  { id: 'k5', title: 'Rose stem', style: 'Floral', kind: 'stencil' as PageKind, size: '7 × 14 cm' },
  { id: 'k6', title: 'Band wrap', style: 'Tribal', kind: 'stencil' as PageKind, size: '20 × 4 cm' },
];

export function Tattoos({ onNavigate }: { onNavigate: Nav }) {
  const { scroller, edge } = usePageScroll();
  const [style, setStyle] = useState('All');
  const [mirrored, setMirrored] = useState<Record<string, boolean>>({ k3: true });
  const list = style === 'All' ? STENCILS : STENCILS.filter((s) => s.style === style);
  return (
    <div className="b2-scroll" ref={scroller}>
      <PageHead title="Tattoos" sub="Stencils for tattoo artists" edge={edge}>
        <button className="b2-iconbtn" aria-label="Search stencils">
          <Ico name="search" size={21} />
        </button>
      </PageHead>

      <motion.section className="b2-deck-wrap" {...rise(0)}>
        <article className="b2-card b2-card-ink b2-studio">
          <span className="b2-card-tex" />
          <span className="b2-card-glow" />
          <div className="b2-studio-text">
            <span className="b2-eyebrow">Stencil studio</span>
            <h3>True-size stencils on plain A4 thermal</h3>
            <div className="b2-cues">
              <span><Ico name="ruler" size={14} />True size</span>
              <span><Ico name="mirror" size={14} />Mirror</span>
              <span><Ico name="check" size={14} sw={2.2} />Fits A4</span>
            </div>
            <button className="b2-btn-white">Upload a design</button>
          </div>
          <span className="b2-studio-sheets">
            <A4Thumb kind="stencil" width={78} className="back" />
            <A4Thumb kind="stencil" width={86} className="front" />
          </span>
        </article>
      </motion.section>

      <motion.div className="b2-chips" {...rise(1)}>
        {STYLES.map((s) => (
          <button key={s} className={`b2-chip${s === style ? ' on' : ''}`} onClick={() => setStyle(s)}>
            {s}
          </button>
        ))}
      </motion.div>

      <motion.section className="b2-sec" {...rise(2)}>
        <SectionHead title="Stencil gallery" count={`${list.length} designs`} />
        <div className="b2-stencils">
          <AnimatePresence mode="popLayout">
            {list.map((s) => {
              const m = !!mirrored[s.id];
              return (
                <motion.article key={s.id} className="b2-stencil" layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}>
                  <span className="b2-stencil-stage">
                    <StencilSheet id={s.id} width={96} mirrored={m} />
                    <button className={`b2-mirror${m ? ' on' : ''}`} aria-pressed={m} aria-label="Mirror" onClick={() => setMirrored((x) => ({ ...x, [s.id]: !m }))}>
                      <Ico name="mirror" size={15} />
                    </button>
                    <span className="b2-size">{s.size}</span>
                  </span>
                  <span className="b2-stencil-foot">
                    <span>
                      <strong>{s.title}</strong>
                      <small>{s.style}</small>
                    </span>
                    <button className="b2-print-mini" aria-label={`Print ${s.title}`} onClick={() => onNavigate('jobs')}>
                      <Icon name="printer" size={18} color="#0B7A3B" />
                    </button>
                  </span>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      </motion.section>

      <motion.section className="b2-sec" {...rise(3)}>
        <SectionHead title="How stencil printing works" />
        <div className="b2-group b2-steps">
          {[
            ['1', 'Pick or upload', 'Line art works best. Photos are traced for you.'],
            ['2', 'Set size and mirror', 'Measure on skin, then mirror so it reads right.'],
            ['3', 'Print on A4 thermal', 'Apply with stencil solution, like carbon paper.'],
          ].map(([n, t, d]) => (
            <div key={n} className="b2-row">
              <span className="b2-step-n">{n}</span>
              <span className="b2-row-main">
                <strong>{t}</strong>
                <span className="b2-row-meta"><span>{d}</span></span>
              </span>
            </div>
          ))}
        </div>
      </motion.section>
    </div>
  );
}

/* ------------------------------------------------------------------ jobs */

const SEGS = ['All', 'Inbox', 'Printing', 'History'] as const;
type Seg = (typeof SEGS)[number];

const STATUS: Record<string, { label: string; cls: string }> = {
  done: { label: 'Printed', cls: 'ok' },
  draft: { label: 'Draft', cls: 'draft' },
  failed: { label: 'Failed', cls: 'bad' },
};

export function Jobs({ onNavigate }: { onNavigate: Nav }) {
  const { scroller, edge } = usePageScroll();
  const [seg, setSeg] = useState<Seg>('All');
  const show = (s: Seg) => seg === 'All' || seg === s;
  const printing = JOBS.find((j) => j.status === 'printing');
  const history = JOBS.filter((j) => j.status === 'done' || j.status === 'draft' || j.status === 'failed');
  return (
    <div className="b2-scroll" ref={scroller}>
      <PageHead title="Jobs" sub="Prints, drafts and pages sent to you" edge={edge}>
        <button className="b2-iconbtn" aria-label="Filter">
          <Ico name="filter" size={21} />
        </button>
      </PageHead>

      <div className="b2-seg" role="tablist">
        {SEGS.map((s) => (
          <button key={s} role="tab" aria-selected={seg === s} className={seg === s ? 'on' : ''} onClick={() => setSeg(s)}>
            {seg === s && <motion.span layoutId="b2-seg" className="b2-seg-pill" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
            <span className="b2-seg-label">
              {s}
              {s === 'Inbox' && <i>{INBOX.length}</i>}
            </span>
          </button>
        ))}
      </div>

      {printing && show('Printing') && (
        <motion.section className="b2-deck-wrap" {...rise(0)}>
          <article className="b2-card b2-card-printer b2-now">
            <span className="b2-card-tex" />
            <span className="b2-card-sweep" />
            <div className="b2-now-top">
              <span className="b2-eyebrow">Printing now on {PRINTER.name}</span>
              <span className="b2-live"><i />Live</span>
            </div>
            <div className="b2-now-main">
              <A4Thumb kind={printing.kind} width={46} />
              <span>
                <strong>{printing.title}</strong>
                <small>Page 1 of {printing.pages} · Darkness normal</small>
              </span>
            </div>
            <div className="b2-progress"><i /></div>
            <div className="b2-now-foot">
              <span>About 40 s left</span>
              <button className="b2-btn-glass">Cancel</button>
            </div>
          </article>
        </motion.section>
      )}

      {show('Inbox') && (
        <motion.section className="b2-sec" {...rise(1)}>
          <SectionHead title="Print inbox" count={`${INBOX.length} waiting`} />
          <p className="b2-sec-note">Pages you send from the Seznik website or a connected AI land here.</p>
          <div className="b2-group">
            {JOBS.filter((j) => j.status === 'inbox').map((j) => (
              <div key={j.id} className="b2-row">
                <span className="b2-thumb-well"><A4Thumb kind={j.kind} width={34} /></span>
                <span className="b2-row-main">
                  <strong>{j.title}</strong>
                  <span className="b2-row-meta">
                    <SourceChip from={j.from ?? 'Website'} />
                    <span>{j.pages} pages</span>
                  </span>
                </span>
                <button className="b2-icon-ghost" aria-label="Dismiss"><Ico name="close" size={16} /></button>
                <button className="b2-pill-green">Print</button>
              </div>
            ))}
          </div>
        </motion.section>
      )}

      {show('History') && (
        <motion.section className="b2-sec" {...rise(2)}>
          <SectionHead title="History" action="Clear" />
          <div className="b2-group">
            {history.map((j) => {
              const st = STATUS[j.status];
              return (
                <div key={j.id} className="b2-row">
                  <span className="b2-thumb-well"><A4Thumb kind={j.kind} width={34} /></span>
                  <span className="b2-row-main">
                    <strong>{j.title}</strong>
                    <span className="b2-row-meta"><span>{j.when} · {j.pages} page{j.pages > 1 ? 's' : ''}</span></span>
                  </span>
                  {j.status === 'failed' ? (
                    <button className="b2-status bad"><Ico name="retry" size={13} sw={2.2} />Retry</button>
                  ) : (
                    <span className={`b2-status ${st.cls}`}>{j.status === 'done' && <Ico name="check" size={12} sw={2.6} />}{st.label}</span>
                  )}
                </div>
              );
            })}
          </div>
          <p className="b2-sec-note center">Shop labels failed: paper ran out. Load paper and tap Retry.</p>
        </motion.section>
      )}
      <button className="b2-ghost-wide" onClick={() => onNavigate('create')}>
        <Ico name="edit" size={17} />
        Start a new page
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ me */

const AIS = [
  { id: 'claude', name: 'Claude', note: 'Connected · can send pages', on: true, bg: '#FFE2D9', fg: '#B4462B' },
  { id: 'chatgpt', name: 'ChatGPT', note: 'Send pages from a chat', on: false, bg: '#E1F5F2', fg: '#1F6F63' },
  { id: 'gemini', name: 'Gemini', note: 'Send pages from a chat', on: false, bg: '#E4ECFF', fg: '#3D6BE0' },
];

const SETTINGS: { icon: IcoName; glyph?: GlyphName; label: string; value?: string }[] = [
  { icon: 'bell', label: 'Notifications', value: 'On' },
  { icon: 'gear', glyph: 'sliders', label: 'Print darkness', value: 'Normal' },
  { icon: 'roll', label: 'Paper type', value: 'Thermal A4' },
  { icon: 'lang', label: 'Language', value: 'English' },
  { icon: 'lock', label: 'Privacy and security' },
  { icon: 'help', label: 'Help and support' },
];

export function Me({ onNavigate }: { onNavigate: Nav }) {
  const { scroller, edge } = usePageScroll();
  return (
    <div className="b2-scroll" ref={scroller}>
      <PageHead title="Me" sub="Account, printer and settings" edge={edge}>
        <button className="b2-iconbtn" aria-label="Settings">
          <Icon name="sliders" size={21} color="#141B18" />
        </button>
      </PageHead>

      <motion.section className="b2-sec b2-sec-first" {...rise(0)}>
        <div className="b2-group b2-account">
          <span className="b2-avatar big">{USER.initials}</span>
          <span className="b2-row-main">
            <strong>{USER.full}</strong>
            <span className="b2-row-meta"><span>{USER.role} · {USER.plan} plan</span></span>
          </span>
          <button className="b2-icon-ghost" aria-label="Edit profile"><Ico name="edit" size={18} /></button>
        </div>
      </motion.section>

      <motion.section className="b2-deck-wrap" {...rise(1)}>
        <article className="b2-card b2-card-cloud b2-me-cloud">
          <span className="b2-card-tex" />
          <span className="b2-card-glow" />
          <div className="b2-card-top">
            <div>
              <span className="b2-eyebrow">Seznik Cloud</span>
              <h3 className="b2-cloud-big">{CLOUD.usedMb} MB <small>of {CLOUD.totalMb} MB used</small></h3>
            </div>
            <span className="b2-plus-tag"><Ico name="star" size={12} sw={2.2} />Plus</span>
          </div>
          <div className="b2-meter"><motion.i style={{ background: '#5FD891' }} initial={{ width: 0 }} animate={{ width: `${(CLOUD.usedMb / CLOUD.totalMb) * 100}%` }} transition={{ duration: 0.9, delay: 0.3 }} /></div>
          <ul className="b2-perks">
            <li><Ico name="check" size={14} sw={2.4} />All premium templates</li>
            <li><Ico name="check" size={14} sw={2.4} />Sync across phone and website</li>
          </ul>
          <div className="b2-cloud-foot">
            <p>Synced {CLOUD.lastSync}</p>
            <button className="b2-btn-white">Upgrade to Plus</button>
          </div>
        </article>
      </motion.section>

      <motion.section className="b2-sec" {...rise(2)}>
        <SectionHead title="My printer" action="Add printer" />
        <div className="b2-group b2-printer-tile">
          <div className="b2-printer-top">
            <PrinterPhoto model={PRINTER.model} height={40} />
            <span className="b2-status ok"><i className="b2-dot" />Connected</span>
          </div>
          <div className="b2-printer-info">
            <span>
              <strong>{PRINTER.name}</strong>
              <small>{PRINTER.btName}</small>
            </span>
            <span className="b2-ring dark">
              <BatteryRing value={PRINTER.battery} size={40} track="#ECF0EE" color="#00B451" />
              <b>{PRINTER.battery}%</b>
            </span>
          </div>
          <div className="b2-kv">
            <span><small>Paper</small>{PRINTER.paper}</span>
            <span><small>Sheets left</small>{PRINTER.sheetsLeft}</span>
            <span><small>Firmware</small>2.4.1</span>
          </div>
          <button className="b2-group-foot">Printer settings<Ico name="chev" size={16} /></button>
        </div>
      </motion.section>

      <motion.section className="b2-sec" {...rise(3)}>
        <SectionHead title="Connected AI apps" />
        <div className="b2-group">
          {AIS.map((a) => (
            <div key={a.id} className="b2-row">
              <Monogram text={a.name[0]} size={36} bg={a.bg} fg={a.fg} />
              <span className="b2-row-main">
                <strong>{a.name}</strong>
                <span className="b2-row-meta"><span>{a.note}</span></span>
              </span>
              {a.on ? <span className="b2-status ok"><i className="b2-dot" />On</span> : <button className="b2-pill-line">Connect</button>}
            </div>
          ))}
        </div>
      </motion.section>

      <motion.section className="b2-sec" {...rise(4)}>
        <SectionHead title="Settings" />
        <div className="b2-group">
          {SETTINGS.map((s) => (
            <button key={s.label} className="b2-row b2-row-btn b2-set">
              <span className="b2-set-ico">{s.glyph ? <Icon name={s.glyph} size={19} color="#2F3431" /> : <Ico name={s.icon} size={19} />}</span>
              <span className="b2-row-main"><strong>{s.label}</strong></span>
              {s.value && <span className="b2-set-val">{s.value}</span>}
              <span className="b2-chev"><Ico name="chev" size={16} /></span>
            </button>
          ))}
          <button className="b2-row b2-row-btn b2-set danger" onClick={() => onNavigate('home')}>
            <span className="b2-set-ico"><Ico name="logout" size={19} /></span>
            <span className="b2-row-main"><strong>Sign out</strong></span>
          </button>
        </div>
        <p className="b2-foot">Seznik A4 Print 4.2 · Made in India</p>
      </motion.section>
    </div>
  );
}
