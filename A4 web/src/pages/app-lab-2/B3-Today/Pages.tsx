/**
 * B3 other tabs in the same editorial language: the create sheet over a dimmed Today, Tattoos (stencil
 * studio), Jobs (inbox, printing now, history) and Me (account, Plus and cloud, printer, AIs, settings).
 */
import { useState } from 'react';
import { motion } from 'motion/react';

import { Icon } from '../shared/Icon';
import { A4Thumb, PrinterPhoto } from '../shared/parts';
import { CLOUD, CREATE_ACTIONS, JOBS, PRINTER, TEMPLATES, USER } from '../shared/data';
import type { LabPage } from '../types';
import { StencilSheet, type StencilArt } from './art';
import { Avatar, Card, Eyebrow, OpenPill, PlusBadge, Screen, SectionTitle, XIcon } from './kit';
import { Home } from './Home';

type Nav = (p: LabPage) => void;

/* ================================================================== create */

export function Create({ onNavigate }: { onNavigate: Nav }) {
  const [hero, ...rest] = CREATE_ACTIONS;
  const sheet = (
    <>
      <motion.div className="b3-dim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} onClick={() => onNavigate('home')} />
      <motion.section
        className="b3-sheet"
        role="dialog"
        aria-label="Create"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 34 }}>
        <span className="b3-grab" />
        <div className="b3-sheet-head">
          <div>
            <Eyebrow>Start something new</Eyebrow>
            <h2>Create</h2>
          </div>
          <span className="b3-sheet-printer">
            <i />
            {PRINTER.name}
          </span>
        </div>

        <motion.button className="b3-create-hero" whileTap={{ scale: 0.98 }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
          <span className="b3-create-sheet">
            <span className="lab2-a4 b3-blank">
              <Icon name="plus" size={22} color="#1E9E52" />
            </span>
          </span>
          <span className="b3-create-hero-text">
            <b>{hero.label}</b>
            <small>{hero.hint}</small>
          </span>
          <XIcon name="arrow" size={20} color="#fff" />
        </motion.button>

        <div className="b3-create-grid">
          {[...rest.map((a) => (a.id === 'template' ? { ...a, label: 'Template' } : a.id === 'convert' ? { ...a, hint: 'Any file to PDF' } : a)), { id: 'ai', label: 'Ask your AI', hint: 'Describe a page', icon: 'text' as const }].map((a, k) => (
            <motion.button
              key={a.id}
              className="b3-create-tile"
              whileTap={{ scale: 0.96 }}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16 + k * 0.04 }}>
              <span className="b3-create-ico">{a.id === 'ai' ? <XIcon name="sparkle" size={24} color="#141B18" /> : <Icon name={a.icon} size={24} color="#141B18" />}</span>
              <span>
                <b>{a.label}</b>
                <small>{a.hint}</small>
              </span>
            </motion.button>
          ))}
        </div>

        <div className="b3-sheet-sect">
          <h3>Recent templates</h3>
          <button className="b3-link">See all</button>
        </div>
        <div className="b3-tpl-row">
          {TEMPLATES.map((t) => (
            <button key={t.id} className="b3-tpl">
              <span className="b3-tpl-sheet">
                <A4Thumb kind={t.kind} width={70} />
                {t.premium && <PlusBadge dark />}
              </span>
              <b>{t.title}</b>
              <small>{t.space}</small>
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
  const list = STENCILS.filter((s) => style === 'All' || s.style === style);
  return (
    <Screen
      page="tattoos"
      onNavigate={onNavigate}
      eyebrow="Stencil studio"
      title="Tattoos"
      right={
        <button className="b3-roundbtn" aria-label="Search stencils">
          <Icon name="search" size={20} color="#141B18" />
        </button>
      }>
      <div className="b3-feed">
        <Card i={0} className="b3-tat-hero">
          <div className="b3-tat-glow" />
          <Eyebrow tone="rgba(255,255,255,0.65)">Featured stencil</Eyebrow>
          <h3>Lotus line, printed true to size</h3>
          <div className="b3-tat-stage">
            <div className="b3-ruler" aria-hidden="true">
              {Array.from({ length: 9 }, (_, k) => (
                <i key={k} className={k % 2 === 0 ? 'big' : ''} />
              ))}
              <span>8 cm</span>
            </div>
            <StencilSheet art="lotus" width={150} mirrored={mirror} style={{ transition: 'transform .3s' }} />
          </div>
          <div className="b3-cues">
            <span>
              <XIcon name="ruler" size={16} color="#fff" />8 cm wide
            </span>
            <button className={mirror ? 'on' : ''} onClick={() => setMirror((m) => !m)}>
              <XIcon name="mirror" size={16} color={mirror ? '#141B18' : '#fff'} />
              Mirror {mirror ? 'on' : 'off'}
            </button>
            <span>
              <Icon name="printer" size={16} color="#fff" accent="#7CE0A5" />
              Print on A4
            </span>
          </div>
        </Card>

        <div className="b3-chips" role="tablist">
          {STYLES.map((s) => (
            <button key={s} role="tab" aria-selected={style === s} className={style === s ? 'on' : ''} onClick={() => setStyle(s)}>
              {s}
            </button>
          ))}
        </div>

        <div className="b3-gallery">
          {list.map((s, k) => (
            <motion.button
              key={s.id}
              className="b3-stencil"
              layout
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + k * 0.05 }}
              whileTap={{ scale: 0.97 }}>
              <span className="b3-stencil-stage">
                <StencilSheet art={s.art} width={92} />
                <span className="b3-stencil-size">{s.size}</span>
              </span>
              <span className="b3-stencil-text">
                <b>{s.title}</b>
                <small>{s.style}</small>
              </span>
            </motion.button>
          ))}
        </div>

        <Card i={2} className="b3-steps">
          <Eyebrow tone="#0B7A3B">How it works</Eyebrow>
          <h4>From design to skin in three steps</h4>
          <ol>
            <li>
              <span>
                <XIcon name="ruler" size={20} />
              </span>
              <b>Size it</b>
              <small>Set the width in cm</small>
            </li>
            <li>
              <span>
                <XIcon name="mirror" size={20} />
              </span>
              <b>Mirror it</b>
              <small>Reads right on skin</small>
            </li>
            <li>
              <span>
                <Icon name="printer" size={20} color="#141B18" />
              </span>
              <b>Print on A4</b>
              <small>Stencil or thermal paper</small>
            </li>
          </ol>
        </Card>
      </div>
    </Screen>
  );
}

/* ================================================================== jobs */

const STATUS: Record<string, { label: string; cls: string }> = {
  done: { label: 'Printed', cls: 'ok' },
  draft: { label: 'Draft', cls: 'draft' },
  failed: { label: 'Failed', cls: 'fail' },
};

export function Jobs({ onNavigate }: { onNavigate: Nav }) {
  const inbox = JOBS.filter((j) => j.status === 'inbox');
  const now = JOBS.find((j) => j.status === 'printing');
  const history = JOBS.filter((j) => j.status === 'done' || j.status === 'draft' || j.status === 'failed');
  return (
    <Screen
      page="jobs"
      onNavigate={onNavigate}
      eyebrow="Inbox · printing · history"
      title="Jobs"
      right={
        <button className="b3-roundbtn" aria-label="Filter">
          <Icon name="sliders" size={20} color="#141B18" />
        </button>
      }>
      <div className="b3-feed">
        {now && (
          <Card i={0} className="b3-now">
            <div className="b3-hero-glow" />
            <div className="b3-now-row">
              <div className="b3-now-text">
                <Eyebrow tone="rgba(255,255,255,0.72)">Printing now</Eyebrow>
                <h3>{now.title}</h3>
                <p>
                  Page 1 of {now.pages} · {PRINTER.name}
                </p>
              </div>
              <div className="b3-now-sheet">
                <A4Thumb kind={now.kind} width={78} />
                <span className="b3-now-head" />
              </div>
            </div>
            <div className="b3-progress">
              <motion.i initial={{ width: '8%' }} animate={{ width: '58%' }} transition={{ duration: 1.6, ease: 'easeOut', delay: 0.3 }} />
            </div>
            <div className="b3-now-foot">
              <span>About 20 seconds left</span>
              <button>
                <XIcon name="pause" size={16} color="#fff" />
                Pause
              </button>
            </div>
          </Card>
        )}

        <SectionTitle title="Waiting for you" count={inbox.length} action="Print all" />
        {inbox.map((j, k) => (
          <Card key={j.id} i={1 + k} className="b3-inbox">
            <div className="b3-inbox-src">
              <span className={`b3-src-dot ${j.from === 'Website' ? 'web' : 'ai'}`}>
                {j.from === 'Website' ? <Icon name="web" size={14} color="#fff" accent="#fff" /> : <XIcon name="sparkle" size={14} color="#fff" />}
              </span>
              From {j.from}
              <span className="b3-dotsep">·</span>
              {j.when}
            </div>
            <div className="b3-inbox-body">
              <div className="b3-inbox-main">
                <b>{j.title}</b>
                <small>
                  {j.pages} pages · A4 · sent to {PRINTER.name}
                </small>
                <div className="b3-inbox-actions">
                  <OpenPill label="Print" />
                  <button className="b3-ghost">Preview</button>
                </div>
              </div>
              <A4Thumb kind={j.kind} width={62} />
            </div>
          </Card>
        ))}

        <SectionTitle title="History" action="See all" />
        <Card i={3} className="b3-group">
          {history.map((j) => (
            <div key={j.id} className="b3-row">
              <A4Thumb kind={j.kind} width={30} />
              <span className="b3-row-text">
                <b>{j.title}</b>
                <small>
                  {j.when} · {j.pages} page{j.pages > 1 ? 's' : ''}
                </small>
              </span>
              {j.status === 'failed' ? (
                <button className="b3-retry">
                  <XIcon name="refresh" size={15} color="#B23A1E" />
                  Retry
                </button>
              ) : (
                <span className={`b3-status ${STATUS[j.status].cls}`}>{STATUS[j.status].label}</span>
              )}
            </div>
          ))}
        </Card>
        <p className="b3-end">Drafts and history sync to your cloud</p>
      </div>
    </Screen>
  );
}

/* ================================================================== me */

const AIS = [
  { id: 'claude', name: 'Claude', on: true },
  { id: 'chatgpt', name: 'ChatGPT', on: false },
  { id: 'gemini', name: 'Gemini', on: false },
];

const SETTINGS: { id: string; label: string; value?: string; icon: Parameters<typeof XIcon>[0]['name'] }[] = [
  { id: 'role', label: 'Profession', value: USER.role, icon: 'star' },
  { id: 'print', label: 'Print darkness', value: 'Normal', icon: 'gear' },
  { id: 'lang', label: 'Language', value: 'English', icon: 'lang' },
  { id: 'notif', label: 'Notifications', value: 'On', icon: 'bell' },
  { id: 'help', label: 'Help and support', icon: 'help' },
];

export function Me({ onNavigate }: { onNavigate: Nav }) {
  const pct = Math.round((CLOUD.usedMb / CLOUD.totalMb) * 100);
  return (
    <Screen
      page="me"
      onNavigate={onNavigate}
      eyebrow="Your account"
      title="Me"
      right={
        <button className="b3-roundbtn" aria-label="Settings">
          <XIcon name="gear" size={20} color="#141B18" />
        </button>
      }>
      <div className="b3-feed">
        <Card i={0} className="b3-profile">
          <Avatar size={60} />
          <div>
            <h3>{USER.full}</h3>
            <p>
              {USER.role} · {USER.plan} plan
            </p>
          </div>
          <button className="b3-ghost">Edit</button>
        </Card>

        <Card i={1} className="b3-cloud">
          <div className="b3-plus-glow" />
          <div className="b3-cloud-top">
            <div>
              <Eyebrow tone="#FFB7A4">Seznik Plus</Eyebrow>
              <h3>Premium templates and 200 MB of cloud</h3>
            </div>
          </div>
          <div className="b3-meter">
            <div className="b3-meter-nums">
              <b>
                {CLOUD.usedMb} MB <span>of {CLOUD.totalMb} MB</span>
              </b>
              <small>
                <XIcon name="cloud" size={16} color="#C3CAC6" />
                Synced {CLOUD.lastSync}
              </small>
            </div>
            <div className="b3-meter-bar">
              <motion.i initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }} />
            </div>
          </div>
          <div className="b3-plus-foot">
            <span>
              <b>Unlock every premium page</b>
              <small>Notices, certificates, CVs</small>
            </span>
            <OpenPill label="Get Plus" />
          </div>
        </Card>

        <Card i={2} className="b3-myprinter">
          <div className="b3-myprinter-photo">
            <span className="b3-live">
              <i />
              Connected
            </span>
            <PrinterPhoto model={PRINTER.model} height={62} />
          </div>
          <div className="b3-myprinter-text">
            <div>
              <Eyebrow tone="#0B7A3B">My printer</Eyebrow>
              <h4>Seznik {PRINTER.name}</h4>
              <small>
                <Icon name="bluetooth" size={14} color="#666D69" />
                {PRINTER.btName}
              </small>
            </div>
            <div className="b3-myprinter-stats">
              <span>
                <Icon name="battery" size={16} color="#141B18" /> {PRINTER.battery}%
              </span>
              <span>
                <Icon name="document" size={16} color="#141B18" /> {PRINTER.sheetsLeft} sheets
              </span>
            </div>
          </div>
        </Card>

        <SectionTitle title="Connected AIs" />
        <Card i={3} className="b3-group">
          {AIS.map((a) => (
            <div key={a.id} className="b3-row">
              <span className="b3-row-ico">
                <XIcon name="sparkle" size={20} color="#141B18" />
              </span>
              <span className="b3-row-text">
                <b>{a.name}</b>
                <small>{a.on ? 'Makes pages, sends them here' : 'Not connected'}</small>
              </span>
              {a.on ? <span className="b3-status ok">Connected</span> : <OpenPill label="Connect" />}
            </div>
          ))}
        </Card>

        <SectionTitle title="Settings" />
        <Card i={4} className="b3-group">
          {SETTINGS.map((s) => (
            <button key={s.id} className="b3-row b3-row-btn">
              <span className="b3-row-ico">
                <XIcon name={s.icon} size={20} color="#141B18" />
              </span>
              <span className="b3-row-text">
                <b>{s.label}</b>
              </span>
              {s.value && <span className="b3-row-val">{s.value}</span>}
              <XIcon name="chevron" size={18} color="#959C98" />
            </button>
          ))}
          <button className="b3-row b3-row-btn b3-signout">
            <span className="b3-row-ico">
              <XIcon name="logout" size={20} color="#B23A1E" />
            </span>
            <span className="b3-row-text">
              <b>Sign out</b>
            </span>
          </button>
        </Card>
        <p className="b3-end">Seznik A4 Print · version 2.6</p>
      </div>
    </Screen>
  );
}
