/**
 * B1 secondary screens in the same language as home: large-title headers that fold into a compact bar on scroll,
 * white cards with hairlines, mint and peach accents.
 */
import { motion } from 'motion/react';
import { useState, type ReactNode } from 'react';

import { CLOUD, CREATE_ACTIONS, INBOX, JOBS, PRINTER, TEMPLATES, USER } from '../shared/data';
import { Icon } from '../shared/Icon';
import { A4Thumb, PrinterPhoto, StatusBar } from '../shared/parts';
import type { LabPage } from '../types';
import { Avatar, Home, SecHead, rise } from './Home';
import { Ic, STENCILS, StencilSheet, type IcName } from './ui';

type Nav = (p: LabPage) => void;

/* ------------------------------------------------------------------ page shell */

function PageShell({ eyebrow, title, actions, children }: { eyebrow: string; title: string; actions?: ReactNode; children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  return (
    <div className="b1-screen">
      <div className={`b1-status b1-status-page${scrolled ? ' solid' : ''}`}>
        <StatusBar />
        <div className="b1-compact">
          <span>{title}</span>
        </div>
      </div>
      <div className="b1-scroll b1-page" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 58)}>
        <header className="b1-phead">
          <div>
            <motion.p className="b1-date" {...rise(0)}>
              {eyebrow}
            </motion.p>
            <motion.h1 className="b1-title" {...rise(0)}>
              {title}
            </motion.h1>
          </div>
          {actions && <div className="b1-phead-acts">{actions}</div>}
        </header>
        {children}
        <div className="b1-pad" />
      </div>
    </div>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button role="switch" aria-checked={on} aria-label={label} className={`b1-switch${on ? ' on' : ''}`} onClick={() => onChange(!on)} />;
}

const STATUS: Record<string, { label: string; cls: string }> = {
  done: { label: 'Printed', cls: 'ok' },
  draft: { label: 'Draft', cls: 'mute' },
  failed: { label: 'Failed', cls: 'bad' },
  printing: { label: 'Printing', cls: 'info' },
  inbox: { label: 'Waiting', cls: 'warn' },
};

function SourceBadge({ from }: { from: string }) {
  const web = from === 'Website';
  return (
    <span className={`b1-src${web ? '' : ' ai'}`}>
      {web ? <Ic name="globe" size={12} sw={2} /> : <Ic name="sparkle" size={12} sw={2} />}
      {from}
    </span>
  );
}

/* ------------------------------------------------------------------ create */

const SHORT_LABEL: Record<string, string> = { blank: 'Blank A4', template: 'Template', pdf: 'Open PDF', scan: 'Scan paper', photo: 'Photos', convert: 'Convert' };
const SHORT_HINT: Record<string, string> = { blank: 'Any design', template: '300+ pages', pdf: 'Edit, sign', scan: 'Camera → PDF', photo: 'Fit to A4', convert: 'Word, MD' };
const ACTION_TINT: Record<string, string> = { blank: '#D9F1E3', template: '#EDE4FF', pdf: '#E4ECFF', scan: '#FFF2C6', photo: '#FDE7F1', convert: '#FFE2D9' };

export function CreatePage({ onNavigate }: { onNavigate: Nav }) {
  return (
    <>
      <Home onNavigate={onNavigate} inert />
      <motion.div className="b1-dim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} onClick={() => onNavigate('home')} />
      <motion.div className="b1-sheet" role="dialog" aria-label="Create" initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 360, damping: 38 }}>
        <span className="b1-grab" />
        <div className="b1-sheet-h">
          <div>
            <h2>Create</h2>
            <p>Make a page, then print it on A4</p>
          </div>
          <span className="b1-pill-soft">
            <i className="b1-live" />
            {PRINTER.name} ready
          </span>
        </div>
        <button className="b1-ask press">
          <span className="b1-ask-ico">
            <Ic name="sparkle" size={18} color="#0B7A3B" />
          </span>
          <span className="b1-ask-ph">Describe a page, e.g. 11 month rent agreement</span>
          <span className="b1-ask-go">
            <Ic name="arrowR" size={16} color="#fff" sw={2.2} />
          </span>
        </button>
        <div className="b1-actions">
          {CREATE_ACTIONS.map((a, i) => (
            <motion.button key={a.id} className="b1-action press" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 + i * 0.035, duration: 0.35 }}>
              <span className="b1-action-ico" style={{ background: ACTION_TINT[a.id] }}>
                <Icon name={a.icon} size={23} color="#141B18" />
              </span>
              <b>{SHORT_LABEL[a.id] ?? a.label}</b>
              <small>{SHORT_HINT[a.id] ?? a.hint}</small>
            </motion.button>
          ))}
        </div>
        <SecHead title="Recent templates" action="All" />
        <div className="b1-rail b1-rail-tight">
          {TEMPLATES.slice(0, 5).map((t) => (
            <button key={t.id} className="b1-rtpl press">
              <span className="b1-rtpl-art">
                {t.premium && (
                  <span className="b1-plus sm">
                    <Ic name="star" size={9} color="#FFB7A4" sw={2.4} />
                    Plus
                  </span>
                )}
                <A4Thumb kind={t.kind} width={52} />
              </span>
              <small>{t.title}</small>
            </button>
          ))}
        </div>
      </motion.div>
    </>
  );
}

/* ------------------------------------------------------------------ tattoos */

const STYLES = ['All', 'Fine line', 'Mandala', 'Lettering', 'Floral', 'Minimal'];
const SIZES = [5, 10, 15, 20];

export function TattoosPage({ onNavigate }: { onNavigate: Nav }) {
  const [sel, setSel] = useState('k2');
  const [size, setSize] = useState(10);
  const [mirror, setMirror] = useState(true);
  const [style, setStyle] = useState('All');
  const current = STENCILS.find((s) => s.id === sel) ?? STENCILS[0];
  const list = style === 'All' ? STENCILS : STENCILS.filter((s) => s.style === style);

  return (
    <PageShell
      eyebrow="Tattoo studio"
      title="Stencils"
      actions={
        <>
          <button className="b1-iconbtn press" aria-label="Search stencils">
            <Icon name="search" size={20} color="#141B18" />
          </button>
          <button className="b1-btn-sm press">
            <Icon name="upload" size={17} color="#141B18" />
            Upload art
          </button>
        </>
      }>
      <motion.section className="b1-sec first" {...rise(1)}>
        <div className="b1-studio">
          <div className="b1-studio-prev">
            <span className="b1-ruler" />
            <StencilSheet art={current.art} width={112} scale={0.45 + (size / 20) * 0.55} mirror={mirror} />
            <span className="b1-dim-label">{size} cm</span>
          </div>
          <div className="b1-studio-ctl">
            <p className="b1-eyebrow dark">Selected</p>
            <b className="b1-studio-name">{current.title}</b>
            <p className="b1-ctl-label">Size on paper</p>
            <div className="b1-seg" role="radiogroup" aria-label="Size">
              {SIZES.map((s) => (
                <button key={s} role="radio" aria-checked={size === s} className={size === s ? 'on' : ''} onClick={() => setSize(s)}>
                  {s}
                </button>
              ))}
            </div>
            <div className="b1-ctl-info">
              <span>
                Paper <b>A4 stencil</b>
              </span>
              <span>
                Line <b>Fine, 0.3 mm</b>
              </span>
            </div>
            <div className="b1-ctl-row">
              <span>
                <Ic name="mirror" size={17} color="#666D69" />
                Mirror
              </span>
              <Switch on={mirror} onChange={setMirror} label="Mirror for transfer" />
            </div>
          </div>
        </div>
        <button className="b1-btn-primary press" onClick={() => onNavigate('jobs')}>
          <Icon name="printer" size={19} color="#fff" accent="#B9F0CF" />
          Print on A4 · {mirror ? 'mirrored' : 'normal'}
        </button>
      </motion.section>

      <motion.div className="b1-chips b1-chips-page" {...rise(2)}>
        {STYLES.map((s) => (
          <button key={s} className={`press${style === s ? ' on' : ''}`} onClick={() => setStyle(s)}>
            {s}
          </button>
        ))}
      </motion.div>

      <motion.section className="b1-sec tight" {...rise(3)}>
        <SecHead title="Stencil library" sub="Fine line art, prints sharp on thermal paper" />
        <div className="b1-stencils">
          {list.map((s) => (
            <button key={s.id} className={`b1-stencil press${s.id === sel ? ' on' : ''}`} onClick={() => setSel(s.id)}>
              <span className="b1-stencil-art">
                <StencilSheet art={s.art} width={78} />
                <span className="b1-stencil-cm">{s.cm} cm</span>
              </span>
              <span className="b1-stencil-meta">
                <span>
                  <b>{s.title}</b>
                  <small>{s.style}</small>
                </span>
                <Icon name="heart" size={18} color={s.id === sel ? '#E2683C' : '#959C98'} accent={s.id === sel ? '#E2683C' : '#DCE1DE'} soft={s.id === sel ? '#FFE2D9' : '#fff'} />
              </span>
            </button>
          ))}
        </div>
      </motion.section>

      <motion.aside className="b1-note mint" {...rise(4)}>
        <span className="b1-note-ico">
          <Icon name="tattoo" size={20} color="#0B7A3B" />
        </span>
        <span>
          <b>Stencil tip</b>
          <small>Print mirrored on thermal stencil paper, then transfer with stencil gel. Keep the page flat for clean lines.</small>
        </span>
      </motion.aside>
    </PageShell>
  );
}

/* ------------------------------------------------------------------ jobs */

const JOB_TABS = ['All', 'Inbox', 'Drafts', 'Printed'] as const;

export function JobsPage({ onNavigate }: { onNavigate: Nav }) {
  const [tab, setTab] = useState<(typeof JOB_TABS)[number]>('All');
  const printing = JOBS.find((j) => j.status === 'printing');
  const history = JOBS.filter((j) => j.status === 'done' || j.status === 'failed' || j.status === 'draft').filter((j) =>
    tab === 'Drafts' ? j.status === 'draft' : tab === 'Printed' ? j.status === 'done' : true,
  );
  const showInbox = tab === 'All' || tab === 'Inbox';
  const showHistory = tab !== 'Inbox';

  return (
    <PageShell
      eyebrow="Print activity"
      title="Jobs"
      actions={
        <button className="b1-iconbtn press" aria-label="Filter">
          <Ic name="filter" size={20} />
        </button>
      }>
      <motion.div className="b1-tabs" {...rise(1)}>
        {JOB_TABS.map((t) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
            {tab === t && <motion.span layoutId="b1-jobtab" className="b1-tabs-thumb" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
            <span>
              {t}
              {t === 'Inbox' && <em>{INBOX.length}</em>}
            </span>
          </button>
        ))}
      </motion.div>

      {printing && tab === 'All' && (
        <motion.section className="b1-sec first" {...rise(2)}>
          <div className="b1-now">
            <div className="b1-now-art">
              <A4Thumb kind={printing.kind} width={46} />
              <span className="b1-scanline" />
            </div>
            <div className="b1-now-txt">
              <span className="b1-eyebrow dark">
                <i className="b1-live" />
                Printing now
              </span>
              <b>{printing.title}</b>
              <small>Page 1 of {printing.pages} · {PRINTER.name}</small>
              <span className="b1-progress">
                <i />
              </span>
            </div>
            <button className="b1-ghost press">Cancel</button>
          </div>
        </motion.section>
      )}

      {showInbox && (
        <motion.section className="b1-sec" {...rise(3)}>
          <div className="b1-sec-h">
            <div>
              <h2>
                Print inbox <span className="b1-count">{INBOX.length}</span>
              </h2>
              <p>Sent from the website or a connected AI</p>
            </div>
            <button className="b1-btn-sm green press">Print all</button>
          </div>
          <div className="b1-card b1-list">
            {INBOX.map((j) => (
              <div key={j.id} className="b1-row">
                <A4Thumb kind={j.kind} width={34} />
                <span className="b1-row-txt">
                  <b>{j.title}</b>
                  <span className="b1-row-meta">
                    <SourceBadge from={j.from} />
                    <small>{j.when}</small>
                  </span>
                </span>
                <button className="b1-btn-sm press" onClick={() => onNavigate('jobs')}>
                  <Icon name="printer" size={16} color="#141B18" />
                  Print
                </button>
              </div>
            ))}
          </div>
        </motion.section>
      )}

      {showHistory && (
        <motion.section className="b1-sec" {...rise(4)}>
          <SecHead title={tab === 'Drafts' ? 'Drafts' : tab === 'Printed' ? 'Printed' : 'History'} action="Clear" />
          <div className="b1-card b1-list">
            {history.map((j) => {
              const st = STATUS[j.status];
              return (
                <div key={j.id} className="b1-row">
                  <A4Thumb kind={j.kind} width={34} />
                  <span className="b1-row-txt">
                    <b>{j.title}</b>
                    <small>
                      {j.when} · {j.pages} {j.pages === 1 ? 'page' : 'pages'}
                    </small>
                  </span>
                  {j.status === 'failed' ? (
                    <button className="b1-retry press">
                      <Ic name="refresh" size={15} sw={2} />
                      Retry
                    </button>
                  ) : (
                    <span className={`b1-status-pill ${st.cls}`}>{st.label}</span>
                  )}
                </div>
              );
            })}
          </div>
        </motion.section>
      )}

      <motion.aside className="b1-note mint" {...rise(5)}>
        <span className="b1-note-ico">
          <Ic name="globe" size={20} color="#0B7A3B" />
        </span>
        <span>
          <b>Print from anywhere</b>
          <small>Send a page from the Seznik website or ask your connected AI to print. It lands here, ready for your A4 Lite.</small>
        </span>
      </motion.aside>
    </PageShell>
  );
}

/* ------------------------------------------------------------------ me */

const AIS = [
  { id: 'claude', name: 'Claude', note: 'Connected · can print and edit', on: true, mono: 'Cl', bg: '#F1E6DC', fg: '#8A4B2A' },
  { id: 'chatgpt', name: 'ChatGPT', note: 'Add with one prompt', on: false, mono: 'GP', bg: '#E6EEEA', fg: '#2F3431' },
  { id: 'gemini', name: 'Gemini', note: 'Add with one prompt', on: false, mono: 'Ge', bg: '#E4ECFF', fg: '#3D6BE0' },
];

const SETTINGS: { icon: IcName; label: string; value?: string }[] = [
  { icon: 'paper', label: 'Paper and print quality', value: 'Thermal A4' },
  { icon: 'lang', label: 'Language', value: 'English' },
  { icon: 'bell', label: 'Notifications', value: 'On' },
  { icon: 'shield', label: 'Privacy and data' },
  { icon: 'help', label: 'Help and support' },
];

export function MePage({ onNavigate }: { onNavigate: Nav }) {
  const pct = Math.round((CLOUD.usedMb / CLOUD.totalMb) * 100);
  return (
    <PageShell
      eyebrow="Account"
      title="Me"
      actions={
        <button className="b1-iconbtn press" aria-label="Settings">
          <Ic name="gear" size={20} />
        </button>
      }>
      <motion.section className="b1-sec first" {...rise(1)}>
        <div className="b1-card b1-account">
          <Avatar size={56} />
          <span className="b1-account-txt">
            <b>{USER.full}</b>
            <small>
              {USER.role} · {USER.plan} plan
            </small>
          </span>
          <button className="b1-btn-sm press">Edit</button>
        </div>
      </motion.section>

      <motion.section className="b1-sec tight" {...rise(2)}>
        <div className="b1-plus-card">
          <div className="b1-plus-top">
            <span className="b1-plus-badge">
              <Ic name="star" size={12} color="#FFB7A4" sw={2.4} />
              Seznik Plus
            </span>
            <span className="b1-plus-price">Phone and web</span>
          </div>
          <b className="b1-plus-h">Premium templates and 200 MB of cloud</b>
          <div className="b1-meter">
            <span className="b1-meter-row">
              <span>
                <Ic name="cloud" size={16} color="#B9F0CF" />
                Cloud storage
              </span>
              <span>
                <b>{CLOUD.usedMb} MB</b> of {CLOUD.totalMb} MB
              </span>
            </span>
            <span className="b1-meter-bar">
              <motion.i initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ delay: 0.35, duration: 0.9, ease: [0.22, 0.8, 0.24, 1] }} />
            </span>
            <small>Synced {CLOUD.lastSync}</small>
          </div>
          <button className="b1-plus-cta press">See Plus plans</button>
        </div>
      </motion.section>

      <motion.section className="b1-sec" {...rise(3)}>
        <SecHead title="Your printer" action="Manage" />
        <div className="b1-card b1-printer">
          <div className="b1-printer-top">
            <span className="b1-printer-ph">
              <PrinterPhoto model={PRINTER.model} style={{ width: 78, height: 'auto' }} />
            </span>
            <span className="b1-printer-txt">
              <b>{PRINTER.name}</b>
              <small>{PRINTER.btName}</small>
              <span className="b1-pill-soft">
                <i className="b1-live" />
                Connected
              </span>
            </span>
          </div>
          <div className="b1-stats">
            <span>
              <small>Battery</small>
              <b>{PRINTER.battery}%</b>
            </span>
            <span>
              <small>Paper</small>
              <b>Thermal A4</b>
            </span>
            <span>
              <small>Sheets left</small>
              <b>{PRINTER.sheetsLeft}</b>
            </span>
          </div>
          <div className="b1-printer-btns">
            <button className="b1-btn-sm press" onClick={() => onNavigate('jobs')}>
              Test print
            </button>
            <button className="b1-btn-sm press">Disconnect</button>
          </div>
        </div>
      </motion.section>

      <motion.section className="b1-sec" {...rise(4)}>
        <SecHead title="Connected AIs" sub="Let an AI make pages and send them to your printer" />
        <div className="b1-card b1-list">
          {AIS.map((a) => (
            <div key={a.id} className="b1-row">
              <span className="b1-mono" style={{ background: a.bg, color: a.fg }}>
                {a.mono}
              </span>
              <span className="b1-row-txt">
                <b>{a.name}</b>
                <small>{a.note}</small>
              </span>
              {a.on ? <span className="b1-status-pill ok">On</span> : <button className="b1-btn-sm press">Connect</button>}
            </div>
          ))}
        </div>
      </motion.section>

      <motion.section className="b1-sec" {...rise(5)}>
        <SecHead title="Settings" />
        <div className="b1-card b1-list">
          {SETTINGS.map((s) => (
            <button key={s.label} className="b1-row b1-setting">
              <span className="b1-set-ico">
                <Ic name={s.icon} size={19} color="#2F3431" />
              </span>
              <span className="b1-row-txt">
                <b>{s.label}</b>
              </span>
              {s.value && <small className="b1-set-val">{s.value}</small>}
              <Ic name="chevR" size={17} color="#C3CAC6" />
            </button>
          ))}
        </div>
        <button className="b1-signout press">
          <Ic name="signout" size={18} />
          Sign out
        </button>
        <p className="b1-version">Seznik A4 Print · version 3.2</p>
      </motion.section>
    </PageShell>
  );
}
