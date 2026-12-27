/**
 * B5 secondary screens: each tab has its own green collapsing hero (large title that lifts into the bar)
 * and a light sheet of cards. Plus the + create sheet over a dimmed home.
 */
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import type { LabPage } from '../types';
import { Icon } from '../shared/Icon';
import type { GlyphName } from '../shared/glyphs';
import { A4Thumb, PrinterPhoto, type PageKind } from '../shared/parts';
import { CLOUD, CREATE_ACTIONS, JOBS, PRINTER, TATTOOS, TEMPLATES, USER } from '../shared/data';
import { Home, PrinterChip } from './Home';
import { BatteryRing, Ico, Monogram, PageHero, SectionHead, SourceChip, TopBar, rise, useHeroScroll, type IcoName } from './ui';
import { StencilSheet } from './stencils';

type Nav = (p: LabPage) => void;

/** Page heroes: 104px bar zone + title block + extra row. */
const PAGE_HERO = 304;

/* ------------------------------------------------------------------ + create */

const TINT: Partial<Record<GlyphName, [string, string]>> = {
  layers: ['#D9F1E3', '#0B7A3B'],
  grid: ['#EDE4FF', '#6B4FD8'],
  document: ['#E4ECFF', '#3D6BE0'],
  scan: ['#FFF2C6', '#8A6A00'],
  photo: ['#FDE7F1', '#B83A78'],
  upload: ['#FFE2D9', '#B4462B'],
};

export function CreateSheet({ onNavigate }: { onNavigate: Nav }) {
  return (
    <>
      <div className="b5-behind">
        <Home onNavigate={onNavigate} still />
      </div>
      <motion.button className="b5-scrim" aria-label="Close" onClick={() => onNavigate('home')} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} />
      <motion.section className="b5-create" role="dialog" aria-label="Create" initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 360, damping: 36 }}>
        <i className="b5-grab" />
        <div className="b5-create-head">
          <span>
            <h2>What will you print?</h2>
            <p>Start from scratch, a file or the camera</p>
          </span>
          <button className="b5-icon-soft" aria-label="Close" onClick={() => onNavigate('home')}>
            <Ico name="close" size={20} />
          </button>
        </div>
        <div className="b5-create-grid">
          {CREATE_ACTIONS.map((a, i) => {
            const [bg, ink] = TINT[a.icon] ?? ['#ECF0EE', '#2F3431'];
            return (
              <motion.button key={a.id} className="b5-create-tile" onClick={() => onNavigate('home')} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.04 }}>
                <span className="b5-create-ico" style={{ background: bg }}>
                  <Icon name={a.icon} size={26} color="#141B18" accent={ink} soft="rgba(255,255,255,0.7)" />
                </span>
                <strong>{a.label}</strong>
                <span>{a.hint}</span>
              </motion.button>
            );
          })}
        </div>
        <SectionHead title="Recent templates" action="All templates" />
        <div className="b5-hscroll b5-recent-tpl">
          {TEMPLATES.slice(0, 5).map((t) => (
            <button key={t.id} className="b5-mini-tpl">
              <span className="b5-mini-stage">
                <A4Thumb kind={t.kind} width={58} />
                {t.premium && (
                  <span className="b5-plus-dot">
                    <Ico name="star" size={9} sw={2.8} />
                  </span>
                )}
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
  const { scroller, scrollY } = useHeroScroll();
  const [style, setStyle] = useState('All');
  const [mirror, setMirror] = useState(true);
  const list = style === 'All' ? STENCILS : STENCILS.filter((s) => s.style === style);
  return (
    <>
      <div className="b5-scroll" ref={scroller}>
        <PageHero scrollY={scrollY} title="Tattoos" sub="Stencils that print true to size">
          <div className="b5-glass-row">
            <span><Ico name="ruler" size={15} />True size</span>
            <span><Ico name="mirror" size={15} />Mirror</span>
            <span><Ico name="roll" size={15} />A4 thermal</span>
          </div>
        </PageHero>
        <div className="b5-sheet">
          <motion.section className="b5-sec b5-sec-first" {...rise(0)}>
            <div className="b5-card b5-studio">
              <div className="b5-studio-text">
                <strong>Your own design</strong>
                <span>Upload a photo or line art. We trace it into a clean stencil.</span>
                <button className="b5-btn-primary small">
                  <Icon name="upload" size={17} color="#fff" accent="#C9F5DA" />
                  Upload
                </button>
              </div>
              <span className="b5-studio-sheet">
                <A4Thumb kind="stencil" width={84} />
              </span>
            </div>
          </motion.section>

          <motion.section className="b5-sec" {...rise(1)}>
            <SectionHead title="Stencil gallery" count={`${list.length}`} />
            <div className="b5-filter-row">
              {STYLES.map((s) => (
                <button key={s} className={`b5-filter${s === style ? ' on' : ''}`} onClick={() => setStyle(s)}>
                  {s}
                </button>
              ))}
            </div>
            <div className="b5-mirror-row">
              <span>
                <strong>Mirror for transfer</strong>
                <small>Flips each design so it reads right on skin</small>
              </span>
              <button className={`b5-switch${mirror ? ' on' : ''}`} role="switch" aria-checked={mirror} aria-label="Mirror for transfer" onClick={() => setMirror((m) => !m)}>
                <i />
              </button>
            </div>
            <div className="b5-stencils">
              <AnimatePresence mode="popLayout">
                {list.map((s) => (
                  <motion.button key={s.id} className="b5-stencil" layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} onClick={() => onNavigate('jobs')}>
                    <span className="b5-stencil-stage">
                      <StencilSheet id={s.id} width={92} mirrored={mirror} />
                      <span className="b5-size">{s.size}</span>
                    </span>
                    <span className="b5-stencil-foot">
                      <strong>{s.title}</strong>
                      <small>{s.style}</small>
                    </span>
                  </motion.button>
                ))}
              </AnimatePresence>
            </div>
          </motion.section>

          <motion.section className="b5-sec" {...rise(2)}>
            <SectionHead title="Printing a stencil" />
            <div className="b5-steps">
              {[
                ['Measure', 'Size it to the spot on skin'],
                ['Mirror', 'Flip so it reads correctly'],
                ['Print', 'Plain A4 thermal, then transfer'],
              ].map(([t, d], i) => (
                <div key={t} className="b5-step">
                  <span className="b5-step-n">{i + 1}</span>
                  <strong>{t}</strong>
                  <small>{d}</small>
                </div>
              ))}
            </div>
          </motion.section>
        </div>
      </div>
      <TopBar
        scrollY={scrollY}
        from={60}
        to={110}
        edge={PAGE_HERO - 28 - 104}
        compactTitle="Tattoos"
        right={
          <button className="b5-glass-btn" aria-label="Search stencils">
            <Ico name="search" size={20} />
          </button>
        }
      />
    </>
  );
}

/* ------------------------------------------------------------------ jobs */

const STATUS: Record<string, { label: string; cls: string; icon?: IcoName }> = {
  done: { label: 'Printed', cls: 'ok', icon: 'check' },
  draft: { label: 'Draft', cls: 'draft', icon: 'edit' },
  failed: { label: 'Paper ran out', cls: 'bad', icon: 'info' },
};

export function Jobs({ onNavigate }: { onNavigate: Nav }) {
  const { scroller, scrollY } = useHeroScroll();
  const inbox = JOBS.filter((j) => j.status === 'inbox');
  const printing = JOBS.find((j) => j.status === 'printing');
  const history = JOBS.filter((j) => j.status === 'done' || j.status === 'draft' || j.status === 'failed');
  return (
    <>
      <div className="b5-scroll" ref={scroller}>
        <PageHero scrollY={scrollY} title="Jobs" sub="Everything you print, in one place">
          <div className="b5-stats">
            <span><b>{inbox.length}</b>Waiting</span>
            <span><b>1</b>Printing</span>
            <span><b>18</b>This week</span>
          </div>
        </PageHero>
        <div className="b5-sheet">
          {printing && (
            <motion.section className="b5-sec b5-sec-first" {...rise(0)}>
              <SectionHead title="Printing now" />
              <div className="b5-card b5-now">
                <div className="b5-now-main">
                  <span className="b5-now-sheet">
                    <A4Thumb kind={printing.kind} width={52} />
                    <i className="b5-now-scan" />
                  </span>
                  <span className="b5-row-main">
                    <strong>{printing.title}</strong>
                    <span className="b5-row-meta"><span>Page 1 of {printing.pages} · {PRINTER.name}</span></span>
                    <span className="b5-progress"><i /></span>
                    <span className="b5-row-meta"><span>About 40 s left</span></span>
                  </span>
                </div>
                <div className="b5-now-foot">
                  <PrinterChip />
                  <button className="b5-btn-soft">Cancel</button>
                </div>
              </div>
            </motion.section>
          )}

          <motion.section className="b5-sec" {...rise(1)}>
            <SectionHead title="Print inbox" count={`${inbox.length} new`} />
            <div className="b5-card">
              {inbox.map((j) => (
                <div key={j.id} className="b5-row">
                  <span className="b5-thumb-well"><A4Thumb kind={j.kind} width={32} /></span>
                  <span className="b5-row-main">
                    <strong>{j.title}</strong>
                    <span className="b5-row-meta">
                      <SourceChip from={j.from ?? 'Website'} />
                      <span>{j.pages} pages · {j.when}</span>
                    </span>
                  </span>
                  <button className="b5-pill">Print</button>
                </div>
              ))}
              <p className="b5-card-note">
                <Ico name="globe" size={14} />
                Send pages from seznik.in or any connected AI.
              </p>
            </div>
          </motion.section>

          <motion.section className="b5-sec" {...rise(2)}>
            <SectionHead title="History" action="Filter" />
            <div className="b5-card">
              {history.map((j) => {
                const st = STATUS[j.status];
                return (
                  <div key={j.id} className="b5-row">
                    <span className="b5-thumb-well"><A4Thumb kind={j.kind} width={32} /></span>
                    <span className="b5-row-main">
                      <strong>{j.title}</strong>
                      <span className={`b5-state ${st.cls}`}>
                        {st.icon && <Ico name={st.icon} size={12} sw={2.4} />}
                        {st.label} · {j.when}
                      </span>
                    </span>
                    {j.status === 'failed' ? (
                      <button className="b5-pill dark"><Ico name="retry" size={14} sw={2.2} />Retry</button>
                    ) : (
                      <button className="b5-round-btn plain" aria-label="More"><Ico name="more" size={18} /></button>
                    )}
                  </div>
                );
              })}
            </div>
            <button className="b5-ghost" onClick={() => onNavigate('create')}>
              <Ico name="edit" size={17} />
              Start a new page
            </button>
          </motion.section>
        </div>
      </div>
      <TopBar
        scrollY={scrollY}
        from={60}
        to={110}
        edge={PAGE_HERO - 28 - 104}
        compactTitle="Jobs"
        compactRight={<PrinterChip />}
        right={
          <button className="b5-glass-btn" aria-label="Search jobs">
            <Ico name="search" size={20} />
          </button>
        }
      />
    </>
  );
}

/* ------------------------------------------------------------------ me */

const AIS = [
  { id: 'claude', name: 'Claude', note: 'Can send pages to your inbox', on: true, bg: '#FFE2D9', fg: '#B4462B' },
  { id: 'chatgpt', name: 'ChatGPT', note: 'Not connected', on: false, bg: '#E1F5F2', fg: '#1F6F63' },
  { id: 'gemini', name: 'Gemini', note: 'Not connected', on: false, bg: '#E4ECFF', fg: '#3D6BE0' },
];

const SETTINGS: { icon?: IcoName; glyph?: GlyphName; label: string; value?: string }[] = [
  { icon: 'bell', label: 'Notifications', value: 'On' },
  { glyph: 'sliders', label: 'Print darkness', value: 'Normal' },
  { icon: 'roll', label: 'Paper', value: 'Thermal A4' },
  { icon: 'lang', label: 'Language', value: 'English' },
  { icon: 'lock', label: 'Privacy' },
  { icon: 'help', label: 'Help and support' },
];

export function Me({ onNavigate }: { onNavigate: Nav }) {
  const { scroller, scrollY } = useHeroScroll();
  return (
    <>
      <div className="b5-scroll" ref={scroller}>
        <PageHero scrollY={scrollY} title={USER.full} sub={`${USER.role} · ${USER.plan} plan`} lead={<span className="b5-avatar big">{USER.initials}</span>}>
          <div className="b5-glass-row">
            <span><Ico name="cloud" size={15} />Synced {CLOUD.lastSync}</span>
            <span><Ico name="spark" size={15} />1 AI connected</span>
          </div>
        </PageHero>
        <div className="b5-sheet">
          <motion.section className="b5-sec b5-sec-first" {...rise(0)}>
            <div className="b5-plus">
              <span className="b5-new-glow" />
              <div className="b5-plus-top">
                <span>
                  <span className="b5-new-tag">Seznik Plus</span>
                  <strong>{CLOUD.usedMb} MB <small>of {CLOUD.totalMb} MB cloud</small></strong>
                </span>
                <span className="b5-ring-wrap">
                  <BatteryRing value={(CLOUD.usedMb / CLOUD.totalMb) * 100} size={52} stroke={5} color="#7BE3A5" track="rgba(255,255,255,0.14)" />
                  <b>{Math.round((CLOUD.usedMb / CLOUD.totalMb) * 100)}%</b>
                </span>
              </div>
              <p>Premium templates for every profession, cloud backup and sync with the website.</p>
              <button className="b5-btn-white">Upgrade to Plus</button>
            </div>
          </motion.section>

          <motion.section className="b5-sec" {...rise(1)}>
            <SectionHead title="My printer" action="Add" />
            <div className="b5-card b5-printer-card">
              <div className="b5-printer-stage">
                <PrinterPhoto model={PRINTER.model} height={46} />
              </div>
              <div className="b5-printer-meta">
                <span>
                  <strong>{PRINTER.name}</strong>
                  <small><i className="b5-pulse" />Connected · {PRINTER.btName}</small>
                </span>
              </div>
              <div className="b5-gauges">
                <span><small>Battery</small><b>{PRINTER.battery}%</b><i className="b5-gauge"><i style={{ width: `${PRINTER.battery}%` }} /></i></span>
                <span><small>Paper</small><b>{PRINTER.sheetsLeft} sheets</b><i className="b5-gauge"><i style={{ width: '46%' }} /></i></span>
              </div>
            </div>
          </motion.section>

          <motion.section className="b5-sec" {...rise(2)}>
            <SectionHead title="Connected AI apps" />
            <div className="b5-card">
              {AIS.map((a) => (
                <div key={a.id} className="b5-row">
                  <Monogram text={a.name[0]} size={36} bg={a.bg} fg={a.fg} />
                  <span className="b5-row-main">
                    <strong>{a.name}</strong>
                    <span className="b5-row-meta"><span>{a.note}</span></span>
                  </span>
                  {a.on ? <span className="b5-on"><i className="b5-pulse" />On</span> : <button className="b5-pill line">Connect</button>}
                </div>
              ))}
            </div>
          </motion.section>

          <motion.section className="b5-sec" {...rise(3)}>
            <SectionHead title="Settings" />
            <div className="b5-card">
              {SETTINGS.map((s) => (
                <button key={s.label} className="b5-row b5-row-btn">
                  <span className="b5-set-ico">{s.glyph ? <Icon name={s.glyph} size={19} color="#2F3431" /> : s.icon && <Ico name={s.icon} size={19} />}</span>
                  <span className="b5-row-main"><strong className="light">{s.label}</strong></span>
                  {s.value && <span className="b5-set-val">{s.value}</span>}
                  <Ico name="chev" size={16} color="#959C98" />
                </button>
              ))}
              <button className="b5-row b5-row-btn danger" onClick={() => onNavigate('home')}>
                <span className="b5-set-ico"><Ico name="logout" size={19} /></span>
                <span className="b5-row-main"><strong className="light">Sign out</strong></span>
              </button>
            </div>
            <p className="b5-foot">Seznik A4 Print 4.2 · Made in India</p>
          </motion.section>
        </div>
      </div>
      <TopBar
        scrollY={scrollY}
        from={60}
        to={110}
        edge={PAGE_HERO - 28 - 104}
        compactTitle={USER.full}
        right={
          <button className="b5-glass-btn" aria-label="Settings">
            <Icon name="sliders" size={20} color="#fff" accent="#7BE3A5" />
          </button>
        }
      />
    </>
  );
}
