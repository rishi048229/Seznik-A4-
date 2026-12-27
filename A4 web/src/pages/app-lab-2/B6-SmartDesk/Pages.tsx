/**
 * B6 other tabs in the same desk language: create sheet (ask your AI first, then actions and templates),
 * Tattoos (stencil settings and gallery), Jobs (inbox, printing now, history) and Me (account, Plus and cloud,
 * printer, connected AIs, settings).
 */
import { useState } from 'react';
import { motion } from 'motion/react';

import { Icon } from '../shared/Icon';
import { A4Thumb, PrinterPhoto } from '../shared/parts';
import { CREATE_ACTIONS, JOBS, PRINTER, TEMPLATES, USER } from '../shared/data';
import type { LabPage } from '../types';
import { StencilSheet, type StencilArt } from './art';
import { Avatar, CloudMeter, PaperNote, PlusTag, Rise, SectionHead, Shell, TabHeader, XIcon, type XName } from './kit';
import { Home } from './Home';

type Nav = (p: LabPage) => void;

/* ================================================================== create */

const SHORT: Record<string, [string, string]> = { blank: ['Blank canvas', 'Design any page'], template: ['Template', '300+ pages'] };
const TINTS: Record<string, string> = { blank: '#D9F1E3', template: '#EDE4FF', pdf: '#E4ECFF', scan: '#FFF2C6', photo: '#FDE7F1', convert: '#FFE2D9' };

export function Create({ onNavigate }: { onNavigate: Nav }) {
  const sheet = (
    <>
      <motion.div className="b6-dim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} onClick={() => onNavigate('home')} />
      <motion.section className="b6-sheet" role="dialog" aria-label="Create" initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 34 }}>
        <span className="b6-grab" />
        <div className="b6-sheet-head">
          <h2>Create</h2>
          <span className="b6-sheet-printer">
            <i className="b6-dot live" />
            Prints on {PRINTER.name}
          </span>
        </div>
        <div className="b6-askbox">
          <XIcon name="sparkle" size={22} color="#0B7A3B" />
          <div>
            <b>Describe a page</b>
            <span>“Rent agreement for 11 months, Pune”</span>
          </div>
          <span className="b6-askbox-send">
            <XIcon name="arrow" size={18} color="#fff" />
          </span>
        </div>
        <p className="b6-sheet-label">Or start with</p>
        <div className="b6-actions">
          {CREATE_ACTIONS.map((a, k) => (
            <motion.button key={a.id} className="b6-action" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 + k * 0.04 }} whileTap={{ scale: 0.97 }}>
              <span className="b6-tile lg" style={{ background: TINTS[a.id], width: 40, height: 40 }}>
                <Icon name={a.icon} size={24} color="#141B18" />
              </span>
              <span className="b6-action-text">
                <b>{SHORT[a.id]?.[0] ?? a.label}</b>
                <small>{SHORT[a.id]?.[1] ?? a.hint}</small>
              </span>
            </motion.button>
          ))}
        </div>
        <div className="b6-sheet-row">
          <p className="b6-sheet-label">Recent templates</p>
          <button className="b6-link sm">All templates</button>
        </div>
        <div className="b6-tpls in-sheet">
          {TEMPLATES.map((t) => (
            <button key={t.id} className="b6-tpl sm">
              <span className="b6-tpl-sheet">
                <A4Thumb kind={t.kind} width={60} />
                {t.premium && <PlusTag />}
              </span>
              <b>{t.title}</b>
            </button>
          ))}
        </div>
      </motion.section>
    </>
  );
  return <Home page="create" onNavigate={onNavigate} overlay={sheet} />;
}

/* ================================================================== tattoos */

const STENCILS: { id: string; title: string; style: string; art: StencilArt; size: string }[] = [
  { id: 's1', title: 'Lotus line', style: 'Fine line', art: 'lotus', size: '8 cm' },
  { id: 's2', title: 'Mandala sun', style: 'Mandala', art: 'mandala', size: '10 cm' },
  { id: 's3', title: 'Script name', style: 'Lettering', art: 'script', size: '12 cm' },
  { id: 's4', title: 'Feather', style: 'Fine line', art: 'feather', size: '9 cm' },
  { id: 's5', title: 'Single rose', style: 'Floral', art: 'rose', size: '7 cm' },
  { id: 's6', title: 'Moon and waves', style: 'Fine line', art: 'moon', size: '6 cm' },
];
const STYLES = ['All', 'Fine line', 'Mandala', 'Lettering', 'Floral'];

export function Tattoos({ onNavigate }: { onNavigate: Nav }) {
  const [style, setStyle] = useState('All');
  const [mirror, setMirror] = useState(true);
  const [size, setSize] = useState(8);
  const list = STENCILS.filter((s) => style === 'All' || s.style === style);
  return (
    <Shell page="tattoos" onNavigate={onNavigate} stickAt={8}>
      <TabHeader
        title="Tattoos"
        sub="Stencils for tattoo artists · 72 designs"
        actions={
          <>
            <button className="b6-iconbtn" aria-label="Search">
              <Icon name="search" size={21} color="#141B18" />
            </button>
            <button className="b6-iconbtn" aria-label="Upload your own design">
              <Icon name="upload" size={21} color="#141B18" />
            </button>
          </>
        }
      />

      <Rise i={0} className="b6-pad">
        <div className="b6-card b6-stencilbar">
          <div className="b6-stencil-preview">
            <StencilSheet art="lotus" width={74} mirrored={mirror} style={{ transition: 'transform .3s' }} />
          </div>
          <div className="b6-stencil-ctrls">
            <b>Print settings</b>
            <div className="b6-size">
              <XIcon name="ruler" size={18} color="#141B18" />
              <input type="range" min={4} max={18} value={size} onChange={(e) => setSize(Number(e.target.value))} aria-label="Stencil width in cm" style={{ ['--p' as string]: `${((size - 4) / 14) * 100}%` }} />
              <span>{size} cm</span>
            </div>
            <div className="b6-toggles">
              <button className={`b6-toggle${mirror ? ' on' : ''}`} onClick={() => setMirror((m) => !m)} aria-pressed={mirror}>
                <XIcon name="mirror" size={16} color={mirror ? '#fff' : '#141B18'} />
                Mirror
              </button>
              <span className="b6-toggle static">
                <Icon name="document" size={16} color="#141B18" />
                A4 stencil
              </span>
            </div>
          </div>
        </div>
      </Rise>

      <div className="b6-filters" role="tablist">
        {STYLES.map((s) => (
          <button key={s} role="tab" aria-selected={style === s} className={style === s ? 'on' : ''} onClick={() => setStyle(s)}>
            {s}
          </button>
        ))}
      </div>

      <div className="b6-gallery">
        {list.map((s, k) => (
          <motion.button key={s.id} layout className="b6-stencil" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + k * 0.05 }} whileTap={{ scale: 0.97 }}>
            <span className="b6-stencil-stage">
              <StencilSheet art={s.art} width={84} mirrored={mirror} />
            </span>
            <span className="b6-stencil-foot">
              <span>
                <b>{s.title}</b>
                <small>
                  {s.style} · {s.size}
                </small>
              </span>
              <span className="b6-print-mini" aria-label="Print">
                <Icon name="printer" size={18} color="#141B18" />
              </span>
            </span>
          </motion.button>
        ))}
      </div>

      <div className="b6-pad">
        <div className="b6-note mint">
          <XIcon name="info" size={20} color="#0B7A3B" />
          <p>Stencils print mirrored at the exact width you set, on A4 stencil transfer paper or plain thermal A4.</p>
        </div>
      </div>
    </Shell>
  );
}

/* ================================================================== jobs */

type JobTab = 'all' | 'inbox' | 'history';

export function Jobs({ onNavigate }: { onNavigate: Nav }) {
  const [tab, setTab] = useState<JobTab>('all');
  const inbox = JOBS.filter((j) => j.status === 'inbox');
  const now = JOBS.find((j) => j.status === 'printing');
  const history = JOBS.filter((j) => j.status === 'done' || j.status === 'draft' || j.status === 'failed');
  const tabs: { id: JobTab; label: string; n?: number }[] = [
    { id: 'all', label: 'All' },
    { id: 'inbox', label: 'Inbox', n: inbox.length },
    { id: 'history', label: 'History' },
  ];
  return (
    <Shell page="jobs" onNavigate={onNavigate} stickAt={8}>
      <TabHeader
        title="Jobs"
        sub={
          <>
            <b className="b6-green">1 printing</b> · {inbox.length} waiting · {history.length} recent
          </>
        }
        actions={
          <button className="b6-iconbtn" aria-label="Filter">
            <Icon name="sliders" size={21} color="#141B18" />
          </button>
        }
      />
      <div className="b6-pad">
        <div className="b6-seg" role="tablist">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
              {tab === t.id && <motion.span layoutId="b6-seg-pill" className="b6-seg-pill" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
              <span className="b6-seg-label">
                {t.label}
                {t.n !== undefined && <i>{t.n}</i>}
              </span>
            </button>
          ))}
        </div>
      </div>

      {tab !== 'history' && now && (
        <Rise i={0} className="b6-pad">
          <div className="b6-card b6-now">
            <div className="b6-now-sheet">
              <A4Thumb kind={now.kind} width={58} />
              <span className="b6-now-scan" />
            </div>
            <div className="b6-now-text">
              <small>
                <i className="b6-dot live" />
                Printing on {PRINTER.name}
              </small>
              <b>{now.title}</b>
              <div className="b6-bar">
                <motion.i initial={{ width: '10%' }} animate={{ width: '58%' }} transition={{ duration: 1.6, delay: 0.3, ease: 'easeOut' }} />
              </div>
              <span className="b6-now-meta">
                Page 1 of {now.pages} · about 20 s left
              </span>
            </div>
            <button className="b6-iconbtn soft" aria-label="Pause">
              <XIcon name="pause" size={18} color="#141B18" />
            </button>
          </div>
        </Rise>
      )}

      {tab !== 'history' && (
        <Rise i={1}>
          <SectionHead title="Print inbox" count={inbox.length} sub="Sent from the website or your AI" action="Print all" />
          <div className="b6-pad b6-stack">
            {inbox.map((j) => (
              <div key={j.id} className="b6-card b6-inbox">
                <A4Thumb kind={j.kind} width={50} />
                <div className="b6-inbox-text">
                  <span className={`b6-src ${j.from === 'Website' ? 'web' : 'ai'}`}>
                    {j.from === 'Website' ? <Icon name="web" size={13} color="#141B18" /> : <XIcon name="sparkle" size={13} color="#141B18" />}
                    {j.from} · {j.when}
                  </span>
                  <b>{j.title}</b>
                  <small>{j.pages} pages · A4</small>
                  <div className="b6-inbox-act">
                    <button className="b6-btn sm">
                      <Icon name="printer" size={16} color="#fff" accent="#B9F3D2" />
                      Print
                    </button>
                    <button className="b6-btn sm ghost">Preview</button>
                    <button className="b6-x" aria-label="Dismiss">
                      <XIcon name="x" size={16} color="#959C98" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Rise>
      )}

      {tab !== 'inbox' && (
        <Rise i={2}>
          <SectionHead title="History" action="Clear" />
          <div className="b6-pad">
            <div className="b6-card b6-list">
              <p className="b6-group-label">Yesterday</p>
              {history.slice(0, 1).map((j) => (
                <HistoryRow key={j.id} j={j} />
              ))}
              <p className="b6-group-label">Earlier</p>
              {history.slice(1).map((j) => (
                <HistoryRow key={j.id} j={j} />
              ))}
            </div>
          </div>
        </Rise>
      )}
      <div className="b6-pad">
        <PaperNote />
      </div>
    </Shell>
  );
}

const STATUS: Record<string, { label: string; cls: string }> = {
  done: { label: 'Printed', cls: 'ok' },
  draft: { label: 'Draft', cls: 'draft' },
  failed: { label: 'Failed', cls: 'fail' },
};

function HistoryRow({ j }: { j: (typeof JOBS)[number] }) {
  return (
    <div className="b6-row">
      <span className="b6-row-thumb">
        <A4Thumb kind={j.kind} width={28} />
      </span>
      <span className="b6-row-text">
        <b>{j.title}</b>
        <small>
          {j.when} · {j.pages} page{j.pages > 1 ? 's' : ''}
        </small>
      </span>
      {j.status === 'failed' ? (
        <button className="b6-retry">
          <XIcon name="refresh" size={15} color="#B23A1E" />
          Retry
        </button>
      ) : (
        <span className={`b6-status ${STATUS[j.status].cls}`}>{STATUS[j.status].label}</span>
      )}
    </div>
  );
}

/* ================================================================== me */

const AIS = [
  { name: 'Claude', on: true, note: 'Connected · made 4 pages this week' },
  { name: 'ChatGPT', on: false, note: 'Not connected' },
  { name: 'Gemini', on: false, note: 'Not connected' },
];

const SETTINGS: { id: string; label: string; value?: string; icon: XName }[] = [
  { id: 'role', label: 'Profession', value: USER.role, icon: 'star' },
  { id: 'print', label: 'Print darkness', value: 'Normal', icon: 'gear' },
  { id: 'lang', label: 'Language', value: 'English', icon: 'lang' },
  { id: 'notif', label: 'Notifications', value: 'On', icon: 'bell' },
  { id: 'help', label: 'Help and support', icon: 'help' },
];

export function Me({ onNavigate }: { onNavigate: Nav }) {
  return (
    <Shell page="me" onNavigate={onNavigate} stickAt={8}>
      <TabHeader
        title="Me"
        sub="Account, printer and settings"
        actions={
          <button className="b6-iconbtn" aria-label="Settings">
            <XIcon name="gear" size={21} color="#141B18" />
          </button>
        }
      />
      <Rise i={0} className="b6-pad b6-stack">
        <div className="b6-card b6-account">
          <Avatar size={56} ring />
          <div>
            <b>{USER.full}</b>
            <small>
              {USER.role} · <span className="b6-plan">{USER.plan} plan</span>
            </small>
          </div>
          <button className="b6-btn sm ghost">Manage</button>
        </div>

        <div className="b6-plus">
          <div className="b6-plus-text">
            <span className="b6-plustag lg">SEZNIK PLUS</span>
            <b>Premium templates and 200 MB of cloud</b>
            <small>Legal notices, certificates, modern CVs and more</small>
          </div>
          <div className="b6-plus-art" aria-hidden="true">
            <A4Thumb kind="certificate" width={54} />
            <A4Thumb kind="notice" width={62} />
          </div>
          <button className="b6-btn dark">Try Plus</button>
        </div>

        <CloudMeter />
      </Rise>

      <Rise i={1}>
        <SectionHead title="Printer" action="Settings" />
        <div className="b6-pad">
          <div className="b6-card b6-printer">
            <div className="b6-printer-stage">
              <PrinterPhoto model={PRINTER.model} height={56} />
            </div>
            <div className="b6-printer-row">
              <div>
                <b>Seznik {PRINTER.name}</b>
                <small>
                  <i className="b6-dot live" />
                  Connected · {PRINTER.btName}
                </small>
              </div>
            </div>
            <div className="b6-kpis">
              <span>
                <b>{PRINTER.battery}%</b>
                <small>Battery</small>
              </span>
              <span>
                <b>{PRINTER.sheetsLeft}</b>
                <small>Sheets left</small>
              </span>
              <span>
                <b>Normal</b>
                <small>Darkness</small>
              </span>
            </div>
          </div>
        </div>
      </Rise>

      <Rise i={2}>
        <SectionHead title="Connected AIs" action="How it works" />
        <div className="b6-pad">
          <div className="b6-card b6-list">
            {AIS.map((a) => (
              <div key={a.name} className="b6-row">
                <span className="b6-tile sm" style={{ background: a.on ? '#D9F1E3' : '#ECF0EE' }}>
                  <XIcon name="sparkle" size={18} color="#141B18" />
                </span>
                <span className="b6-row-text">
                  <b>{a.name}</b>
                  <small>{a.note}</small>
                </span>
                {a.on ? <span className="b6-status ok">On</span> : <button className="b6-btn sm ghost">Connect</button>}
              </div>
            ))}
          </div>
        </div>
      </Rise>

      <Rise i={3}>
        <SectionHead title="Settings" />
        <div className="b6-pad">
          <div className="b6-card b6-list">
            {SETTINGS.map((s) => (
              <button key={s.id} className="b6-row">
                <span className="b6-tile sm">
                  <XIcon name={s.icon} size={18} color="#141B18" />
                </span>
                <span className="b6-row-text">
                  <b>{s.label}</b>
                </span>
                {s.value && <span className="b6-row-val">{s.value}</span>}
                <XIcon name="chevron" size={18} color="#959C98" />
              </button>
            ))}
            <button className="b6-row danger">
              <span className="b6-tile sm" style={{ background: '#FFE2D9' }}>
                <XIcon name="logout" size={18} color="#B23A1E" />
              </span>
              <span className="b6-row-text">
                <b>Sign out</b>
              </span>
            </button>
          </div>
        </div>
      </Rise>
      <p className="b6-foot">Seznik A4 Print · version 2.6</p>
    </Shell>
  );
}
